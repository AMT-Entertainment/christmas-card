(() => {
  const messages = {
    en: {
      greeting:'Merry Christmas', swipe:'Swipe up to open', open:'Open Christmas card', close:'Return to envelope',
      enlarge:'Enlarge card', fit:'Fit card', save:'Save personalized card', preparing:'Preparing your card…',
      failed:'Could not create the card. Try again.',
      alt:'A toy elf shovels snow beside a snowman, a decorated truck and a Christmas tree.'
    },
    de: {
      greeting:'Frohe Weihnachten', swipe:'Zum Öffnen hochwischen', open:'Weihnachtskarte öffnen', close:'Zurück zum Umschlag',
      enlarge:'Karte vergrößern', fit:'Karte einpassen', save:'Persönliche Karte speichern', preparing:'Deine Karte wird erstellt…',
      failed:'Karte konnte nicht erstellt werden. Bitte erneut versuchen.',
      alt:'Ein Spielzeugelf schaufelt Schnee neben einem Schneemann, einem geschmückten Lkw und einem Weihnachtsbaum.'
    },
    pl: {
      greeting:'Wesołych Świąt', swipe:'Przesuń w górę, aby otworzyć', open:'Otwórz kartkę świąteczną', close:'Wróć do koperty',
      enlarge:'Powiększ kartkę', fit:'Dopasuj kartkę', save:'Zapisz spersonalizowaną kartkę', preparing:'Przygotowuję kartkę…',
      failed:'Nie udało się utworzyć kartki. Spróbuj ponownie.',
      alt:'Figurka elfa odśnieża ulicę obok bałwana, udekorowanej ciężarówki i choinki.'
    }
  };
  const params = new URLSearchParams(location.search);
  const preferred = (params.get('lang') || params.get('language') || 'en').toLowerCase().split('-')[0];
  const lang = ['de','pl'].includes(preferred) ? preferred : 'en';
  window.cardLanguage = { lang, messages, copy:messages[lang] };
})();
