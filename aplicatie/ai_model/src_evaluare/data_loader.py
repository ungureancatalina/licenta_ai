import json
import pandas as pd

def load_data(path: str) -> pd.DataFrame:
    """
    Încarcă datele dintr-un fișier JSON și le returnează sub forma unui DataFrame Pandas.
    :param path: Calea absolută sau relativă către fișierul JSON.
    :return: DataFrame Pandas conținând datele.
    :raises FileNotFoundError: Dacă fișierul specificat nu există la calea indicată.
    """
    try:
        with open(path, "r", encoding = "utf8") as file:
            data = json.load(file)
        return pd.DataFrame(data)
    except FileNotFoundError:
        raise FileNotFoundError(f"Nu există fişierul: {path}")
