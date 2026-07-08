import random
import re
import numpy as np


class EmotionalAugmenter:
    """
    Clasă responsabilă pentru augmentarea datelor textuale prin înlocuirea cuvintelor
    cu sinonime specifice fiecărei emoții sau prin modificarea intensificatorilor.
    Acest proces ajută la balansarea claselor minoritare din setul de date.
    """

    def __init__(self):
        self.emotion_synonyms = {
            "fericit": ["bucuros", "vesel", "încântat", "entuziasmat", "radios", "mulțumit"],
            "bucurie": ["fericire", "veselie", "satisfacție", "entuziasm"],
            "zâmbet": ["surâs", "râs", "veselie"],
            "râd": ["zâmbesc", "chicotesc", "mă distrez"],
            "minunat": ["fantastic", "grozav", "extraordinar", "superb", "excelent"],
            "perfect": ["ideal", "excelent", "minunat", "grozav"],
            "iubesc": ["ador", "apreciez", "prețuiesc"],

            "trist": ["supărat", "melancolic", "deprimat", "abătut", "posomorât", "îndurerat"],
            "tristețe": ["melancolie", "depresie", "durere", "suferință"],
            "plâng": ["lăcrimez", "mă văiet", "suspină"],
            "singur": ["izolat", "abandonat", "părăsit", "singuratic"],
            "gol": ["vid", "deșert", "pustiu"],
            "durere": ["suferință", "chin", "tortură", "agonie"],
            "pierdut": ["rătăcit", "dezorientat", "confuz"],

            "furios": ["nervos", "iritat", "enervat", "supărat", "înfuriat", "turbat"],
            "furie": ["mânie", "iritare", "nervozitate", "supărare"],
            "enervat": ["iritat", "nervos", "furios", "agitat"],
            "urăsc": ["detest", "nu suport", "îmi displace"],
            "supărat": ["nervos", "iritat", "furios", "contrariat"],

            "frică": ["teamă", "spaimă", "groază", "panică", "anxietate"],
            "speriat": ["îngrijorat", "anxios", "îngrozit", "panicat", "temător"],
            "teamă": ["frică", "spaimă", "groază", "panică"],
            "îngrijorat": ["anxios", "neliniștit", "îngrozit", "speriat"],
            "panică": ["groază", "teroare", "spaimă"],
            "tremur": ["mă cutremur", "mă înfior", "mă înspăimânt"],

            "surprins": ["uimit", "șocat", "uluit", "mirat", "stupefiat"],
            "surpriză": ["uimire", "mirare", "stupefacție"],
            "șocat": ["uimit", "surprins", "uluit", "stupefiat"],
            "neașteptat": ["surprinzător", "imprevizibil", "neprevăzut"],

            "încredere": ["siguranță", "certitudine", "convingere", "credință"],
            "sigur": ["convins", "încrezător", "cert", "hotărât"],
            "calm": ["liniștit", "relaxat", "senin", "pașnic"],
            "liniștit": ["calm", "relaxat", "senin", "tihnit"],
            "puternic": ["tare", "rezistent", "robust", "solid"],

            "normal": ["obișnuit", "uzual", "comun", "standard"],
            "ok": ["bine", "în regulă", "acceptabil"],
        }

        self.intensifiers = {
            "foarte": ["extrem de", "incredibil de", "enorm de", "teribil de"],
            "puțin": ["ușor", "cam", "destul de"],
            "mult": ["enorm", "teribil", "extrem"],
        }

        self.negations = ["nu", "n-", "nici", "nicidecum", "deloc"]

    def augment_text(self, text: str, augmentation_prob: float = 0.3) -> str:
        """
        Modifică un text înlocuind aleatoriu unele cuvinte cu sinonimele lor
        sau schimbând intensificatorii (ex: 'foarte' devine 'extrem de').
        :param text: Textul original.
        :param augmentation_prob: Probabilitatea de a înlocui un cuvânt eligibil (0.0 - 1.0).
        :return: Textul augmentat (modificat).
        """

        words = text.split()
        augmented_words = []

        for i, word in enumerate(words):
            word_lower = word.lower()

            if word_lower in self.emotion_synonyms and random.random() < augmentation_prob:
                synonym = random.choice(self.emotion_synonyms[word_lower])
                if word[0].isupper():
                    synonym = synonym.capitalize()
                augmented_words.append(synonym)
            elif word_lower in self.intensifiers and random.random() < augmentation_prob:
                intensifier = random.choice(self.intensifiers[word_lower])
                augmented_words.append(intensifier)
            else:
                augmented_words.append(word)

        return " ".join(augmented_words)

    def augment_batch(self, texts: list, n_augmentations: int = 1, augmentation_prob: float = 0.3) -> list:
        """
        Aplică augmentarea pe o listă întreagă de texte. Păstrează textul original
        și adaugă N versiuni augmentate ale acestuia (dacă diferă).
        :param texts: Lista de texte originale.
        :param n_augmentations: Câte versiuni noi se vor genera per text original.
        :param augmentation_prob: Probabilitatea modificării fiecărui cuvânt.
        :return: Lista extinsă conținând textele originale și pe cele augmentate.
        """

        augmented_texts = []
        for text in texts:
            augmented_texts.append(text)
            for _ in range(n_augmentations):
                augmented = self.augment_text(text, augmentation_prob)
                if augmented != text:
                    augmented_texts.append(augmented)

        return augmented_texts

    def augment_with_labels(self, texts: list, labels: np.ndarray, n_augmentations: int = 1, augmentation_prob: float = 0.3) -> tuple:
        """
        Similar cu `augment_batch`, dar gestionează și multiplicarea etichetelor
        astfel încât un text nou generat să primească eticheta textului din care a provenit.
        :param texts: Lista de texte originale.
        :param labels: Matricea etichetelor originale.
        :param n_augmentations: Numărul de versiuni noi per text.
        :param augmentation_prob: Probabilitatea de alterare a cuvintelor.
        :return: Tuplu (texte_augmentate_lista, etichete_augmentate_array).
        """

        augmented_texts = []
        augmented_labels = []

        for i, text in enumerate(texts):
            augmented_texts.append(text)
            augmented_labels.append(labels[i])

            for _ in range(n_augmentations):
                augmented = self.augment_text(text, augmentation_prob)
                if augmented != text:
                    augmented_texts.append(augmented)
                    augmented_labels.append(labels[i])

        return augmented_texts, np.array(augmented_labels)

    def selective_augment(self, texts: list, labels: np.ndarray,
                          target_emotions: list = None,
                          n_augmentations: int = 2) -> tuple:

        augmented_texts = list(texts)
        augmented_labels = list(labels)

        for i, text in enumerate(texts):
            if target_emotions is None or any(labels[i][j] == 1 for j in target_emotions):
                for _ in range(n_augmentations):
                    augmented = self.augment_text(text, augmentation_prob=0.4)
                    if augmented != text:
                        augmented_texts.append(augmented)
                        augmented_labels.append(labels[i])

        return augmented_texts, np.array(augmented_labels)


def augment_training_data(texts_train: list, labels_train: np.ndarray, n_augmentations: int = 1, augmentation_prob: float = 0.3) -> tuple:
    """
    Funcție wrapper (helper) pentru instanțierea și rularea procesului complet
    de augmentare a setului de antrenament.
    :param texts_train: Lista cu texte de antrenament.
    :param labels_train: Array-ul Numpy cu etichetele de antrenament.
    :param n_augmentations: Câte variante să se genereze per text.
    :param augmentation_prob: Gradul de agresivitate al înlocuirilor (0 - 1).
    :return: Tuplu (texte_augmentate, etichete_corespunzătoare).
    """

    augmenter = EmotionalAugmenter()
    return augmenter.augment_with_labels(
        texts_train, labels_train,
        n_augmentations, augmentation_prob
    )


def balance_emotions_with_augmentation(texts_train: list, labels_train: np.ndarray, emotions: list) -> tuple:
    """
    Echilibrează dinamic setul de date. Identifică emoția cu cele mai multe exemple
    și generează progresiv date artificiale (prin sinonime) pentru celelalte emoții
    până când acestea ating cel puțin 70% din frecvența clasei majoritare.
    :param texts_train: Lista de texte de antrenament.
    :param labels_train: Matricea etichetelor.
    :param emotions: Lista cu numele celor 7 emoții.
    :return: Setul de date și etichetele finale, mult mai echilibrate.
    """
    augmenter = EmotionalAugmenter()

    emotion_counts = labels_train.sum(axis=0)
    max_count = emotion_counts.max()

    augmented_texts = list(texts_train)
    augmented_labels = list(labels_train)

    for i, emotion in enumerate(emotions):
        if emotion_counts[i] < max_count * 0.7:
            n_augmentations = int((max_count - emotion_counts[i]) / emotion_counts[i])
            n_augmentations = min(n_augmentations, 3)

            for j, text in enumerate(texts_train):
                if labels_train[j][i] == 1:
                    for _ in range(n_augmentations):
                        augmented = augmenter.augment_text(text, augmentation_prob=0.4)
                        if augmented != text:
                            augmented_texts.append(augmented)
                            augmented_labels.append(labels_train[j])

    return augmented_texts, np.array(augmented_labels)
