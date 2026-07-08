import re
import spacy

nlp = spacy.load("ro_core_news_sm")

def preprocessing_text(text):
    """
    Preprocesează textul prin conversia la litere mici, înlocuirea semnelor de punctuație
    repetate cu expresii textuale și eliminarea caracterelor nedorite sau a linkurilor.
    :param text: Textul original brut.
    :return: Textul preprocesat și curățat.
    """

    text = text.lower()
    text = re.sub(r"!{2,}", " foarte entuziast ", text)
    text = re.sub(r"\?{2,}", " foarte confuz ", text)
    text = re.sub(r"<\|.*?\|>", " ", text)
    text = re.sub(r"http\S+|www\S+", " ", text)
    text = re.sub(r"[^a-zăîâşțA-ZĂÎÂŞŢ0-9\s!\?:.,]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()

    return text

def preprocessing_tokens_word2vec(text):
    """
    Preprocesează textul și îl împarte în tokeni (cuvinte) pentru modelul Word2Vec.
    :param text: Textul original brut.
    :return: O listă de cuvinte (tokeni) curățate.
    """
    clean = preprocessing_text(text)
    return clean.split()
