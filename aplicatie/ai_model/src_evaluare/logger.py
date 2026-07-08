import csv
import os

LOG_DIR = "../logs"
LOG_FILE = os.path.join(LOG_DIR, "experiment_log.csv")

os.makedirs(LOG_DIR, exist_ok=True)

COLUMNS = [
    "timestamp",
    "model",
    "vectorization",
    "preprocessing",
    "ngram_range",
    "max_features",
    "min_df",
    "vector_size",
    "window",
    "epochs_w2v",
    "bert_pooling",
    "bert_max_length",
    "bert_embedding_dim",
    "scaler",
    "logreg_penalty",
    "logreg_C",
    "potential_tresholds",
    "latent_dim",
    "decision_rule",
    "reconstruction_metric",
    "emotion_decision",
    "encoder_layers",
    "dropout",
    "loss_weights",
    "learning_rate",
    "epochs",
    "batch_size_ae",
    "early_stop_patience",
    "lr_reduce_factor",
    "classifier",
    "ae_monitor",
    "mlp_layers",
    "batch_size_mlp",
    "gap_thresholds",
    "confidence_gates",
    "regularization",
    "accuracy_macro",
    "precision_macro",
    "recall_macro",
    "f1_macro",
    "exact_match_accuracy",
    "hamming_loss",
    "micro_f1",
    "micro_precision",
    "micro_recall"
]

def log_experiment(row: dict):
    """
    Salvează rezultatele și parametrii unui experiment într-un fișier CSV.
    Dacă fișierul nu există, îl creează și adaugă header-ul (capul de tabel) automat.
    :param row: Dicționar care conține valorile pentru fiecare coloană definită în COLUMNS.
                Cheile care nu sunt în COLUMNS vor fi ignorate.
    """

    file_exists = os.path.isfile(LOG_FILE)

    with open(LOG_FILE, "a", newline = "", encoding = "utf8") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS, extrasaction="ignore")
        if not file_exists:
            writer.writeheader()
        writer.writerow(row)
