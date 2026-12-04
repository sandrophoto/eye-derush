// Eye Derush : langue de la page (français dans le HTML, anglais dans data-en) et formulaire d'inscription.
(() => {
  const root = document.documentElement;
  const texts = [...document.querySelectorAll('[data-en]')].map((el) => ({ el, fr: el.textContent, en: el.dataset.en }));
  const attrs = [];
  document.querySelectorAll('*').forEach((el) => {
    for (const name of el.getAttributeNames()) {
      if (name.startsWith('data-en-')) {
        const target = name.slice('data-en-'.length);
        attrs.push({ el, target, fr: el.getAttribute(target), en: el.getAttribute(name) });
      }
    }
  });
  // Les images, leurs variantes téléphone et les liens vers elles : -fr.webp devient -en.webp.
  const files = [...document.querySelectorAll('img[src*="-fr."], source[srcset*="-fr."], a[href*="-fr."]')]
    .map((el) => {
      const target = el.matches('img') ? 'src' : el.matches('source') ? 'srcset' : 'href';
      return { el, target, fr: el.getAttribute(target) };
    });

  let lang = 'fr';
  const setLang = (next) => {
    lang = next;
    root.lang = lang;
    texts.forEach((t) => { t.el.textContent = t[lang]; });
    attrs.forEach((a) => a.el.setAttribute(a.target, a[lang]));
    files.forEach((f) => f.el.setAttribute(f.target, lang === 'en' ? f.fr.replace('-fr.', '-en.') : f.fr));
    try { localStorage.setItem('eye-derush-lang', lang); } catch { /* navigation privée : la langue n'est pas retenue */ }
  };

  document.querySelector('[data-lang-toggle]').addEventListener('click', () => setLang(lang === 'fr' ? 'en' : 'fr'));
  let saved = null;
  try { saved = localStorage.getItem('eye-derush-lang'); } catch { /* idem */ }
  const asked = new URLSearchParams(location.search).get('lang');   // ?lang=en : lien direct vers la page anglaise
  const wanted = ['fr', 'en'].includes(asked) ? asked : saved || ((navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en');
  if (wanted === 'en') setLang('en');

  // Inscription : l'adresse part chez FormSubmit ; « c'est noté » seulement quand le service l'a confirmé.
  const words = {
    fr: { invalid: 'Cette adresse semble incomplète. Écrivez-la comme nom@exemple.com.', sending: 'Envoi…',
          done: (mail) => `C’est noté : les nouvelles iront à ${mail}.`, failed: 'L’envoi n’a pas abouti. Réessayez dans une minute.' },
    en: { invalid: 'That address looks incomplete. Write it as name@example.com.', sending: 'Sending…',
          done: (mail) => `Noted: the news will go to ${mail}.`, failed: 'That did not go through. Try again in a minute.' },
  };
  document.querySelectorAll('form[data-endpoint]').forEach((form) => {
    const input = form.querySelector('input[type="email"]'), help = form.querySelector('[aria-live]'), button = form.querySelector('button');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const valid = input.checkValidity();
      input.toggleAttribute('aria-invalid', !valid);
      if (!valid) { help.textContent = words[lang].invalid; input.focus(); return; }
      if (form.querySelector('[name="_honey"]').value) return;   // un robot a rempli le champ caché
      const mail = input.value.trim();
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      help.textContent = words[lang].sending;
      fetch(form.dataset.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: mail, page: lang, _subject: 'Eye Derush : inscription aux nouvelles', _template: 'table', _captcha: 'false' }),
      })
        .then((response) => response.json())
        .then((data) => {
          const ok = String(data.success) === 'true';
          help.textContent = ok ? words[lang].done(mail) : words[lang].failed;
          if (ok) form.reset();
        })
        .catch(() => { help.textContent = words[lang].failed; })
        .finally(() => { button.disabled = false; button.removeAttribute('aria-busy'); });
    });
  });
})();
