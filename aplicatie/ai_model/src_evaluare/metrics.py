import numpy as np
from sklearn.metrics import precision_recall_fscore_support
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score, hamming_loss

def compute_macro_metrics(y_true, y_pred):
    """
    Calculează metricile de evaluare globale (macro și micro) pentru model.
    :param y_true: Etichetele reale (ground truth).
    :param y_pred: Predicțiile generate de model.
    :return: Dicționar conținând metricile calculate (acuratețe, precizie, recall, F1, hamming loss).
    """
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_true, y_pred, average = "macro", zero_division = 0
    )
    accuracy = np.mean([
        np.mean(y_true[i] == y_pred[i])
        for i in range(len(y_true))
    ])

    exact_match_acc = accuracy_score(y_true, y_pred)
    micro_f1 = f1_score(y_true, y_pred, average='micro', zero_division=0)
    hamming = hamming_loss(y_true, y_pred)
    micro_precision = precision_score(y_true, y_pred, average='micro', zero_division=0)
    micro_recall = recall_score(y_true, y_pred, average='micro', zero_division=0)

    return {
        "accuracy_macro": round(float(accuracy), 4),
        "precision_macro": round(float(precision), 4),
        "recall_macro": round(float(recall), 4),
        "f1_macro": round(float(f1), 4),
        "exact_match_accuracy": round(exact_match_acc, 4),
        "hamming_loss": round(hamming, 4),
        "micro_f1": round(micro_f1, 4),
        "micro_precision": round(micro_precision, 4),
        "micro_recall": round(micro_recall, 4),
    }
