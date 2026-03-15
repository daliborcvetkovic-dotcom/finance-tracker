# Lične finansije – praćenje po danu, mesecu i godini

Jednostavna aplikacija za praćenje prihoda i rashoda.

## Pokretanje

1. Otvori folder `finance-tracker` u Cursoru ili u Exploreru.
2. Dvaput klikni na `index.html` da se otvori u pregledaču.

Ili otvori fajl preko menija **File → Open File** u pregledaču i izaberi `index.html`.

## Funkcije

- **Više valuta** – transakcije mogu biti u **RSD**, **EUR**, **CZK** ili **USD**. Pri unosu izabereš valutu.
- **Prikaz u željenoj valuti** – izbor „Prikaži iznose u” pretvara sve iznose (kartice i listu) u dinare, evre, češke krune ili dolare prema unetim kursevima.
- **Kursna lista** – dugme „Kursna lista” otvara panel gde unosiš koliko dinara (RSD) vredi 1 EUR, 1 USD i 1 CZK. Pregled odmah pokazuje npr. „1 CZK = X RSD”. Kada menjaš kurs, svi prikazi se automatski preračunavaju.
- **Prihodi i rashodi** – unos iznosa, valute, kategorije, datuma i opciono napomene
- **Pregled po periodu:** Dan / Mesec / Godina
- **Kartice** – ukupni prihodi, rashodi i balans za izabrani period (u izabranoj valuti)
- **Brisanje** – klik na × pored transakcije
- **Čuvanje** – transakcije i kursovi se čuvaju u pregledaču (localStorage)

## Kategorije

- Prihodi: Plate, Freelance, Ostali prihodi  
- Rashodi: Hrana, Stan/računi, Transport, Zabava, Zdravlje, Ostali rashodi  

Aplikacija radi potpuno offline.
