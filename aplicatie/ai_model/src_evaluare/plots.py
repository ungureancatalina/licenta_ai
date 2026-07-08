import os
import json
from collections import Counter
from itertools import combinations

import numpy as np
import pandas as pd
import seaborn as sns
import matplotlib.pyplot as plt
from sklearn.metrics import multilabel_confusion_matrix


def plot_label_distribution(labels_matrix: np.ndarray, emotions: list) -> None:
    """
    Afișează distribuția (frecvența) fiecărei emoții în setul de date.
    :param labels_matrix: Matrice binară cu etichetele reale (N_samples x N_emotions).
    :param emotions: Lista cu numele emoțiilor.
    """

    plt.figure(figsize=(8, 5))
    plt.bar(emotions, labels_matrix.sum(axis=0), color='pink', edgecolor='black')
    plt.title("Distribuția etichetelor în date")
    plt.ylabel("Frecvență")
    plt.grid(axis='y', linestyle='--', alpha=0.5)
    plt.show()


def plot_text_length(texts: list) -> None:
    """
    Afișează o histogramă a numărului de cuvinte per text.
    :param texts: Lista de texte preprocesate.
    """

    lengths = [len(str(text).split()) for text in texts]

    plt.figure(figsize=(8, 5))
    plt.hist(lengths, bins=20, color='pink', edgecolor='black')
    plt.title("Distribuția lungimii textelor")
    plt.xlabel("Număr de cuvinte")
    plt.ylabel("Frecvență")
    plt.show()

    print("\nStatistici lungime texte:")
    print(pd.Series(lengths).describe())


def plot_emotion_correlations(labels_matrix: np.ndarray, emotions: list) -> None:
    """
    Generează un heatmap cu matricea de corelație între diferitele emoții.
    :param labels_matrix: Matrice binară cu etichetele reale.
    :param emotions: Lista cu numele emoțiilor.
    """

    corr_matrix = pd.DataFrame(labels_matrix, columns=emotions).corr()

    plt.figure(figsize=(8, 6))
    sns.heatmap(corr_matrix, annot=True, cmap="RdPu", fmt=".2f", vmin=-1, vmax=1)
    plt.title("Corelațiile dintre emoții")
    plt.show()


def plot_labels_per_text(labels_matrix: np.ndarray) -> None:
    """
    Arată câte texte au 0, 1, 2 sau mai multe emoții asociate (multi-label).
    :param labels_matrix: Matrice binară cu etichetele reale.
    """

    labels_per_text = labels_matrix.sum(axis=1)

    plt.figure(figsize=(5, 5))
    plt.hist(labels_per_text, bins=np.arange(0, 6) - 0.5, color='pink', rwidth=0.8, edgecolor='black')
    plt.title("Numărul de etichete per text")
    plt.xlabel("Număr de etichete")
    plt.ylabel("Frecvență")
    plt.xticks(range(5))
    plt.show()

    print("\nDistribuție etichete per text:")
    print(pd.Series(labels_per_text).value_counts().sort_index())


def plot_confusion_matrices(y_true: np.ndarray, y_pred: np.ndarray, emotions: list,
                            save_dir: str = "../confusion") -> None:
    """
    Generează și salvează matrici de confuzie, distribuția erorilor și tiparele de confuzie.
    :param y_true: Etichetele reale (N x 7).
    :param y_pred: Etichetele prezise (N x 7).
    :param emotions: Lista numelor de emoții.
    :param save_dir: Directorul unde se vor salva imaginile.
    """

    os.makedirs(save_dir, exist_ok=True)
    mcm = multilabel_confusion_matrix(y_true, y_pred)

    fig, axes = plt.subplots(2, 4, figsize=(20, 10))
    axes = axes.ravel()

    for idx, (emotion, cm) in enumerate(zip(emotions, mcm)):
        sns.heatmap(cm, annot=True, fmt='d', cmap='Blues',
                    xticklabels=['Pred 0', 'Pred 1'], yticklabels=['True 0', 'True 1'],
                    ax=axes[idx], cbar=False, annot_kws={'size': 12})

        tn, fp, fn, tp = cm.ravel()
        precision = tp / (tp + fp) if (tp + fp) > 0 else 0
        recall = tp / (tp + fn) if (tp + fn) > 0 else 0
        f1 = 2 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0
        accuracy = (tp + tn) / (tp + tn + fp + fn)

        axes[idx].set_title(f'{emotion}\nAcc: {accuracy:.2%} | P: {precision:.2%} | R: {recall:.2%} | F1: {f1:.2%}',
                            fontweight='bold')
        axes[idx].set_xlabel('Predicted')
        axes[idx].set_ylabel('True')

    axes[7].axis('off')
    plt.suptitle('Confusion Matrix per Emoție', fontsize=16, fontweight='bold')
    plt.tight_layout()
    plt.savefig(os.path.join(save_dir, 'confusion_matrix_per_emotion.png'), dpi=300)
    plt.close()

    co_occurrence = np.zeros((len(emotions), len(emotions)))
    for i in range(len(y_true)):
        for true_idx in np.where(y_true[i] == 1)[0]:
            for pred_idx in np.where(y_pred[i] == 1)[0]:
                co_occurrence[true_idx, pred_idx] += 1

    row_sums = co_occurrence.sum(axis=1, keepdims=True)
    co_occurrence_norm = np.divide(co_occurrence, row_sums, where=row_sums != 0)

    plt.figure(figsize=(10, 8))
    sns.heatmap(co_occurrence_norm, annot=True, fmt='.2f', cmap='YlOrRd', xticklabels=emotions, yticklabels=emotions)
    plt.title('Confusion Matrix Agregată (Normalizată)', fontweight='bold')
    plt.savefig(os.path.join(save_dir, 'confusion_matrix_aggregated.png'), dpi=300)
    plt.close()


def plot_evaluation_metrics(save_path: str = 'grafic_rezultate_emotii.pdf') -> None:
    """
    Generează un grafic academic comparativ (Precizie, Acoperire, F1) între validare și testare.
    :param save_path: Calea unde va fi salvat fișierul.
    """

    plt.rcParams.update({'font.family': 'serif', 'font.size': 12})

    emotions = ['Bucurie', 'Tristețe', 'Furie', 'Frică', 'Neutru', 'Surpriză', 'Încredere', 'Macro Avg']
    prec_val, prec_test = [0.73, 0.64, 0.50, 0.50, 0.60, 0.32, 0.47, 0.54], [0.78, 0.59, 0.53, 0.46, 0.64, 0.44, 0.41, 0.55]
    rec_val, rec_test = [0.64, 0.43, 0.75, 0.65, 0.37, 0.40, 0.48, 0.53], [0.72, 0.40, 0.71, 0.59, 0.45, 0.51, 0.45, 0.55]
    f1_val, f1_test = [0.68, 0.51, 0.60, 0.56, 0.46, 0.35, 0.48, 0.52], [0.75, 0.47, 0.61, 0.51, 0.53, 0.47, 0.43, 0.54]

    y = np.arange(len(emotions))
    height = 0.35
    fig, axes = plt.subplots(1, 3, figsize=(15, 8), sharey=True)

    def plot_bars(ax, val_data, test_data, title):
        rects1 = ax.barh(y - height / 2, val_data, height, label='Validare', color='#4C72B0', edgecolor='white')
        rects2 = ax.barh(y + height / 2, test_data, height, label='Test', color='#DD8452', edgecolor='white')
        ax.bar_label(rects1, padding=4, fmt='%.2f', fontsize=10)
        ax.bar_label(rects2, padding=4, fmt='%.2f', fontsize=10)
        ax.set_title(title, fontweight='bold')
        ax.set_xlim(0, 1.15)
        ax.axhline(y=6.5, color='gray', linestyle='--')
        ax.spines['top'].set_visible(False)
        ax.spines['right'].set_visible(False)

    plot_bars(axes[0], prec_val, prec_test, 'Precizie (Precision)')
    plot_bars(axes[1], rec_val, rec_test, 'Acoperire (Recall)')
    plot_bars(axes[2], f1_val, f1_test, 'Scor F1')

    axes[0].invert_yaxis()
    axes[0].set_yticks(y)
    axes[0].set_yticklabels(emotions, fontweight='bold')

    handles, labels = axes[0].get_legend_handles_labels()
    fig.legend(handles, labels, loc='upper center', bbox_to_anchor=(0.5, 1.05), ncol=2, frameon=False)

    plt.tight_layout()
    plt.savefig(save_path, dpi=300, bbox_inches='tight')
    plt.close()
    print(f"Graficul de evaluare a fost salvat în '{save_path}'.")


def count_multilabel_texts(file_path: str) -> None:
    """
    Numără și returnează textele care conțin mai mult de o singură emoție dintr-un fișier JSON.
    :param file_path: Calea către fișierul JSON.
    """
    if not os.path.exists(file_path):
        print(f"Eroare: Fișierul {file_path} nu există.")
        return

    with open(file_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    multi_label = sum(1 for item in data if sum(item.get("agreed_labels", [])) > 1)

    print(f"Texte multi-label în '{os.path.basename(file_path)}': {multi_label} / {len(data)}")

def compute_and_plot_dataset_statistics(
    train_path="../data/train.json",
    valid_path="../data/valid.json",
    test_path="../data/test.json",
    emotions=None
    ):
        if emotions is None:
            emotions = ['Tristețe', 'Surpriză', 'Frică', 'Furie', 'Neutru', 'Încredere', 'Bucurie']

        splits = {}
        for name, path in [("train", train_path), ("valid", valid_path), ("test", test_path)]:
            with open(path, "r", encoding="utf-8") as f:
                splits[name] = json.load(f)

        all_data = splits["train"] + splits["valid"] + splits["test"]

        all_counts = [sum(item["agreed_labels"]) for item in all_data]
        dist = Counter(all_counts)
        total = len(all_counts)
        for k in sorted(dist):
            print(f"  {k} etichetă/etichete: {dist[k]} instanțe ({dist[k] / total * 100:.1f}%)")

        print("\n=== Multi-label per split ===")
        for name, data in splits.items():
            n = len(data)
            multi = sum(1 for item in data if sum(item["agreed_labels"]) > 1)
            print(f"  {name}: {n} total, {multi} multi-label ({multi / n * 100:.1f}%)")

        cooc = Counter()
        for item in all_data:
            active = [emotions[i] for i, v in enumerate(item["agreed_labels"]) if v == 1]
            if len(active) >= 2:
                for pair in combinations(sorted(active), 2):
                    cooc[pair] += 1

        for pair, cnt in cooc.most_common(10):
            print(f"  {pair[0]} + {pair[1]}: {cnt}")

        lengths = [len(item["text"].split()) for item in all_data]
        print(f"  Medie: {np.mean(lengths):.1f} cuvinte")
        print(f"  Mediană: {np.median(lengths):.1f} cuvinte")
        print(f"  Min: {min(lengths)}, Max: {max(lengths)}")