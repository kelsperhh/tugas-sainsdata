import json
import re
from pathlib import Path
import numpy as np
import pandas as pd
from scipy.stats import chi2_contingency
from sklearn.dummy import DummyClassifier
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS, TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.pipeline import Pipeline

CSV_PATH = Path("data_src/Tugas_P8_Movie_Review_FINAL/04_movie_reviews_raw_300.csv")
OUT_JSON = Path("data_dasbor.json")

ASPECTS = {
    "cerita": {
        "label": "Cerita / Alur",
        "pilihan": "A",
        "kategori": "keputusan",
        "keywords": [
            "plot", "story", "storyline", "script", "screenplay", "writing",
            "writer", "writers", "narrative", "ending", "twist", "climax",
            "premise", "character", "characters", "subplot"
        ],
    },
    "akting": {
        "label": "Akting / Pemeran",
        "pilihan": "B",
        "kategori": "keputusan",
        "keywords": [
            "acting", "actor", "actors", "actress", "actresses", "cast",
            "casting", "performance", "performances", "role", "roles",
            "play", "played", "playing", "portrayal", "star", "stars"
        ],
    },
    "tempo": {
        "label": "Tempo / Penyuntingan",
        "pilihan": "C",
        "kategori": "keputusan",
        "keywords": [
            "pace", "pacing", "paced", "slow", "boring", "bored", "drag",
            "drags", "dragged", "long", "length", "runtime", "edit",
            "edited", "editing", "editor", "rushed", "tedious"
        ],
    },
    "sutradara": {
        "label": "Sutradara",
        "pilihan": None,
        "kategori": "konteks",
        "keywords": ["director", "directing", "direction", "directed", "filmmaker"],
    },
    "visual": {
        "label": "Visual / Efek",
        "pilihan": None,
        "kategori": "konteks",
        "keywords": [
            "visual", "visuals", "effects", "effect", "cgi", "cinematography",
            "camera", "shot", "shots", "scene", "scenes", "look", "looks", "special"
        ],
    },
    "audio": {
        "label": "Musik / Audio",
        "pilihan": None,
        "kategori": "konteks",
        "keywords": ["music", "musical", "score", "sound", "soundtrack", "song", "songs", "audio", "noise"],
    },
    "humor": {
        "label": "Humor / Komedi",
        "pilihan": None,
        "kategori": "konteks",
        "keywords": ["funny", "humor", "humour", "comedy", "comedic", "joke", "jokes", "laugh", "laughs", "hilarious", "wit", "witty"],
    },
    "dialog": {
        "label": "Dialog",
        "pilihan": None,
        "kategori": "konteks",
        "keywords": ["dialogue", "dialog", "lines", "line", "speech", "talk", "talking", "banter"],
    },
}


def short_quote(text: str, keywords: list[str], max_len: int = 185) -> str:
    """Ambil potongan kalimat pendek (<= max_len karakter) yang memuat kata kunci."""
    clean = " ".join(text.split())
    sentences = re.split(r"(?<=[.!?])\s+", clean)
    kw_set = set(keywords)
    for s in sentences:
        words = set(re.findall(r"[a-z]+", s.lower()))
        if words & kw_set and len(s) >= 35:
            if len(s) <= max_len:
                return s
            return s[: max_len - 3].rsplit(" ", 1)[0] + "..."
    return (clean[: max_len - 3].rsplit(" ", 1)[0] + "...") if len(clean) > max_len else clean


def main():
    df = pd.read_csv(CSV_PATH)
    assert len(df) == 300, f"Expected 300 rows, got {len(df)}"
    assert (df["source_label"] == "positive").sum() == 150
    assert (df["source_label"] == "negative").sum() == 150

    df["is_neg"] = (df["source_label"] == "negative").astype(int)
    df["word_count"] = df["review_text"].apply(lambda t: len(str(t).split()))

    # 1. Deskriptif: panjang ulasan & distribusi
    wc = df["word_count"]
    wc_pos = df.loc[df["is_neg"] == 0, "word_count"]
    wc_neg = df.loc[df["is_neg"] == 1, "word_count"]
    bins = [0, 300, 600, 900, 1200, 1500, 2500]
    bin_labels = ["<300", "300-599", "600-899", "900-1199", "1200-1499", "1500+"]
    hist_pos = np.histogram(wc_pos, bins=bins)[0].tolist()
    hist_neg = np.histogram(wc_neg, bins=bins)[0].tolist()

    # Kata paling sering per kelas
    def top_words(texts, n=15):
        counts = {}
        for t in texts:
            for w in re.findall(r"[a-z]{3,}", t.lower()):
                if w not in ENGLISH_STOP_WORDS and w not in {"film", "movie", "films", "movies", "one", "like", "just", "time", "good"}:
                    counts[w] = counts.get(w, 0) + 1
        return sorted(counts.items(), key=lambda x: x[1], reverse=True)[:n]

    top_words_pos = [{"word": w, "count": c} for w, c in top_words(df.loc[df["is_neg"] == 0, "review_text"])]
    top_words_neg = [{"word": w, "count": c} for w, c in top_words(df.loc[df["is_neg"] == 1, "review_text"])]

    # 2. Aspek: deteksi kamus kata kunci & statistik diagnostik
    aspek_stats = []
    quotes = {}
    base_neg_rate = df["is_neg"].mean()  # 0.5

    for key, cfg in ASPECTS.items():
        pattern = re.compile(r"\b(" + "|".join(re.escape(k) for k in cfg["keywords"]) + r")\b")
        has_aspect = df["review_text"].apply(lambda t: bool(pattern.search(t.lower())))
        df[f"asp_{key}"] = has_aspect

        total_m = int(has_aspect.sum())
        neg_m = int(df.loc[has_aspect, "is_neg"].sum())
        pos_m = total_m - neg_m
        pct_total = round(100.0 * total_m / len(df), 2)
        pct_neg = round(100.0 * neg_m / total_m, 2) if total_m > 0 else 0.0

        no_aspect = ~has_aspect
        neg_no = int(df.loc[no_aspect, "is_neg"].sum())
        pos_no = int(no_aspect.sum()) - neg_no
        pct_neg_no = round(100.0 * neg_no / int(no_aspect.sum()), 2) if no_aspect.sum() > 0 else 0.0

        # Odds ratio (Haldane-Anscombe 0.5 jika ada sel 0)
        a, b, c, d = neg_m, pos_m, neg_no, pos_no
        if min(a, b, c, d) == 0:
            or_val = ((a + 0.5) * (d + 0.5)) / ((b + 0.5) * (c + 0.5))
        else:
            or_val = (a * d) / (b * c)
        lift = (neg_m / total_m) / base_neg_rate if total_m > 0 else 1.0

        # Chi-square
        contingency = [[neg_m, pos_m], [neg_no, pos_no]]
        chi2, p_val, _, _ = chi2_contingency(contingency)

        aspek_stats.append({
            "key": key,
            "label": cfg["label"],
            "pilihan": cfg["pilihan"],
            "kategori": cfg["kategori"],
            "keywords": cfg["keywords"],
            "total": total_m,
            "pos": pos_m,
            "neg": neg_m,
            "pct_total": pct_total,
            "pct_neg": pct_neg,
            "pct_neg_tanpa": pct_neg_no,
            "odds_ratio": round(float(or_val), 3),
            "lift": round(float(lift), 3),
            "chi2": round(float(chi2), 3),
            "p_value": round(float(p_val), 4),
        })

        # Kutipan pendek (<= 185 char) untuk positif dan negatif
        q_list = []
        for sent_val, sent_name in [(1, "negative"), (0, "positive")]:
            sub = df[(has_aspect) & (df["is_neg"] == sent_val)]
            for _, row in sub.head(2).iterrows():
                q_list.append({
                    "review_id": row["review_id"],
                    "sentiment": sent_name,
                    "quote": short_quote(row["review_text"], cfg["keywords"]),
                })
        quotes[key] = q_list

    # 3. Prediktif: TF-IDF + LogisticRegression (5-fold StratifiedKFold, seed 42)
    X = df["review_text"].values
    y = df["is_neg"].values  # 1 = negative, 0 = positive

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    pipe = Pipeline([
        ("tfidf", TfidfVectorizer(stop_words="english", max_features=3000, ngram_range=(1, 2), min_df=2)),
        ("clf", LogisticRegression(random_state=42, max_iter=1000, C=1.0)),
    ])
    y_pred = cross_val_predict(pipe, X, y, cv=cv)

    dummy = DummyClassifier(strategy="most_frequent")
    y_dummy = cross_val_predict(dummy, X, y, cv=cv)

    cm = confusion_matrix(y, y_pred).tolist()  # [[TN(pos->pos), FP(pos->neg)], [FN(neg->pos), TP(neg->neg)]]
    metrics_model = {
        "accuracy": round(float(accuracy_score(y, y_pred)), 4),
        "precision_neg": round(float(precision_score(y, y_pred, pos_label=1)), 4),
        "recall_neg": round(float(recall_score(y, y_pred, pos_label=1)), 4),
        "f1_neg": round(float(f1_score(y, y_pred, pos_label=1)), 4),
        "confusion_matrix": cm,
        "baseline_accuracy": round(float(accuracy_score(y, y_dummy)), 4),
    }

    # Fit full model untuk koefisien & prediksi interaktif di browser
    pipe.fit(X, y)
    vec = pipe.named_steps["tfidf"]
    clf = pipe.named_steps["clf"]
    vocab = vec.vocabulary_
    idf = vec.idf_
    coefs = clf.coef_[0]
    intercept = float(clf.intercept_[0])

    # Kata pembeda terkuat (diagnostik)
    inv_vocab = {idx: term for term, idx in vocab.items()}
    sorted_idx = np.argsort(coefs)
    top_neg_predictors = [{"word": inv_vocab[i], "coef": round(float(coefs[i]), 4)} for i in sorted_idx[-15:][::-1]]
    top_pos_predictors = [{"word": inv_vocab[i], "coef": round(float(coefs[i]), 4)} for i in sorted_idx[:15]]

    # Ekspor koefisien ringkas untuk JS (hanya kata dengan |coef| >= 0.05 atau semua 3000? 3000 kecil sekali, ~100KB)
    model_export = {
        "intercept": round(intercept, 6),
        "tokens": {
            term: [round(float(idf[idx]), 5), round(float(coefs[idx]), 5)]
            for term, idx in vocab.items()
        },
    }

    # 4. Preskriptif default (ambang >= 20% kemunculan, >= 60% negatif)
    kandidat = [a for a in aspek_stats if a["kategori"] == "keputusan"]
    lolos = [a for a in kandidat if a["pct_total"] >= 20.0 and a["pct_neg"] >= 60.0]
    if lolos:
        lolos_sorted = sorted(lolos, key=lambda x: x["neg"], reverse=True)
        rekomendasi_default = lolos_sorted[0]["pilihan"]
    else:
        rekomendasi_default = "D"

    output = {
        "meta": {
            "judul": "Analisis Sentimen dan Aspek Ulasan Film untuk Menentukan Prioritas Perbaikan Film",
            "total_reviews": int(len(df)),
            "pos_count": 150,
            "neg_count": 150,
            "seed": 42,
            "rekomendasi_default": rekomendasi_default,
        },
        "deskriptif": {
            "word_count": {
                "min": int(wc.min()),
                "q1": int(wc.quantile(0.25)),
                "median": int(wc.median()),
                "mean": round(float(wc.mean()), 1),
                "q3": int(wc.quantile(0.75)),
                "max": int(wc.max()),
                "pos_median": int(wc_pos.median()),
                "neg_median": int(wc_neg.median()),
            },
            "hist_bins": bin_labels,
            "hist_pos": hist_pos,
            "hist_neg": hist_neg,
            "top_words_pos": top_words_pos,
            "top_words_neg": top_words_neg,
        },
        "aspek": aspek_stats,
        "quotes": quotes,
        "diagnostik": {
            "top_neg_predictors": top_neg_predictors,
            "top_pos_predictors": top_pos_predictors,
        },
        "prediktif": {
            "metrics": metrics_model,
            "model": model_export,
        },
    }

    OUT_JSON.write_text(json.dumps(output, ensure_ascii=False), encoding="utf-8")
    print(f"Saved {OUT_JSON} ({OUT_JSON.stat().st_size / 1024:.1f} KB)")
    print("Rekomendasi default (20% / 60%):", rekomendasi_default)
    for a in aspek_stats:
        print(f"  {a['label']:22s} | total={a['total']:3d} ({a['pct_total']:5.1f}%) | neg={a['neg']:3d} ({a['pct_neg']:5.1f}%) | OR={a['odds_ratio']:5.2f} | p={a['p_value']:.4f}")
    print("Model 5-fold CV:", metrics_model)


if __name__ == "__main__":
    main()
