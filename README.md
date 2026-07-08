# Nova - Arhitectură bazată pe autoencoder pentru detecția emoțiilor în jurnalizarea digitală

Aplicație web pentru analiza emoțiilor din texte în limba română. Proiectul este structurat în trei componente independente: modelul AI, backend-ul Node.js și frontend-ul React.

---

## Structura proiectului

```
aplicatia/ 
├── aplicatie/ 
│ ├── ai_model/ # Modelul de detecție a emoțiilor (Python) 
│ │ ├── src/ # Pipeline folosit de aplicație
│ │ ├── src_evaluare/ # Pipeline complet cu antrenare şi evaluare academică pe RED V2
│ │ ├── data/ # Setul de date RED V2 
│ │ ├── models/ # Modele Keras salvate + scaler + embeddings 
│ │ ├── logs/ # Jurnalul experimentelor 
│ │ └── confusion/ # Matrici de confuzie generate 
│ ├── backend/ # Server Express (TypeScript)
│ └── frontend/ # Aplicație  (React + Vite)
└── Anexe/
```

---

## Jurnalizarea digitală

Avem nevoie de 3 terminale deschise simultan.

### 1. Model AI 

```bash
cd aplicatie/ai_model/src
python ai_server.py
```

### 2. Backend

```bash
cd aplicatie/backend
npm install
npx ts-node src/server.ts
```

### 3. Frontend

```bash
cd aplicatie/frontend
npm install
npm run dev
```

---

## Arhitectură bazată pe autoencoder

Această componentă este separată de aplicație și servește pentru reproductibilitatea experimentelor din lucrare. Conține pipeline-ul complet de antrenare și evaluare pe setul RED V2.

```bash
cd aplicatie/ai_model/src_evaluare
python main.py
```

Implicit rulează `run_evaluation_pipeline()`, care încarcă modelele existente din `../models/` și afișează metricile pe validare și test.

Dacă vrem antrenare completă, deschidem `main.py` și schimbăm în `__main__`:

```python
if __name__ == "__main__":
    run_training_pipeline()   
```

> Notă: Din motive de spațiu, în arhivă sunt incluse complet doar modelele pentru Bucurie. Pentru restul emoțiilor sunt incluse 1-2 modele `.keras` ca exemplu.