# Uporabniški vmesnik (UI)

Spletni uporabniški vmesnik sistema za upravljanje energije v pametnem domu.

## Zahteve
- Node.js 26.0.0, Angular 22.3.0, npm 12.2.3

## Zagon
```bash
npm install

npm start
```
Po zagonu ukazov je stran na voljo na naslovu http://127.0.0.1:4200/

## Strani

- /devices: stran za pregled naprav
- /usage: stran za pregled porabe energije


## Opombe
- Za prikaz naprav mora delovati storitev [home-energy-devices](https://github.com/rso-project-team04/home-energy-devices).
- Za pravilno prikazovanje porabe posamezne naprave in skupne porabe mora poleg storitve [home-energy-devices](https://github.com/rso-project-team04/home-energy-devices) biti na voljo tudi NATS (navodila v [home-energy-infra](https://github.com/rso-project-team04/home-energy-infra)).

