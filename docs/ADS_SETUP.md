# Publicité KTP Immobilier — AdSense + AdMob

## A. Google AdSense (site web)

1. Aller sur https://www.google.com/adsense/
2. Créer un compte / site : `https://ktp-immobilier.vercel.app` (ou votre domaine)
3. Après validation, récupérer :
   - ID éditeur : `ca-pub-xxxxxxxxxxxxxxxx`
   - Unités publicitaires (slots) : Accueil, Annonces, Détail
4. Variables Vercel (Settings → Environment Variables) :

```
NEXT_PUBLIC_ADSENSE_CLIENT_ID=ca-pub-xxxxxxxxxxxxxxxx
NEXT_PUBLIC_ADSENSE_SLOT_HOME=1234567890
NEXT_PUBLIC_ADSENSE_SLOT_ANNONCES=1234567891
NEXT_PUBLIC_ADSENSE_SLOT_DETAIL=1234567892
NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR=1234567893
```

5. Mettre à jour `public/ads.txt` :
```
google.com, pub-xxxxxxxxxxxxxxxx, DIRECT, f08c47fec0942fa0
```
(sans le préfixe `ca-` dans ads.txt — uniquement `pub-...`)

6. Redéployer. Vérifier https://votredomaine/ads.txt

## B. Google AdMob (application mobile)

1. https://admob.google.com/ → Apps → Ajouter une app (Android)
2. Récupérer App ID : `ca-app-pub-xxxx~yyyy`
3. Créer unités : Bannière + Interstitiel
4. Variables :

```
NEXT_PUBLIC_ADMOB_APP_ID_ANDROID=ca-app-pub-xxxx~yyyy
NEXT_PUBLIC_ADMOB_BANNER_UNIT=ca-app-pub-xxxx/zzzz
NEXT_PUBLIC_ADMOB_INTERSTITIAL_UNIT=ca-app-pub-xxxx/wwww
```

5. Dans l'APK Capacitor / Kotlin :
   - AndroidManifest.xml → meta-data com.google.android.gms.ads.APPLICATION_ID
   - Plugin @capacitor-community/admob (ou SDK natif)
6. Les pubs AdMob ne s'affichent pas dans le navigateur web — uniquement dans l'APK.

## C. Où les pubs s'affichent (code actuel)

| Page | AdSense | Dashboard pro |
|------|---------|---------------|
| Accueil / | Bannière | Non |
| /annonces | Bannière | Non |
| /annonces/[id] | Rectangle | Non |
| /dashboard/* | Aucune | — |

## D. Mode test

Tant que les variables ne sont pas renseignées, un placeholder grisé s'affiche.
Mettre NEXT_PUBLIC_ADS_PLACEHOLDER=0 pour masquer les placeholders.
