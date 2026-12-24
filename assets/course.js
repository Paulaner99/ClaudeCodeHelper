// Quizzes, copy buttons and tick boxes. The pages are readable without it.
const it = document.documentElement.lang === 'it';

// <div class="quiz"> question, one <button> per answer (data-right on the good one), <p class="why" hidden>
for (const quiz of document.querySelectorAll('.quiz')) {
  const answers = [...quiz.querySelectorAll('button')];
  const why = quiz.querySelector('.why');
  why.setAttribute('role', 'status');
  const explanation = why.innerHTML;
  why.textContent = '';
  why.hidden = false;
  for (const button of answers) {
    button.addEventListener('click', () => {
      const right = 'right' in button.dataset;
      button.classList.add(right ? 'is-right' : 'is-wrong');
      button.disabled = true;
      if (right) {
        for (const other of answers) other.disabled = true;
        why.innerHTML = `<b>${it ? 'Giusto.' : 'Right.'}</b> ${explanation}`;
      } else {
        why.innerHTML = `<b>${it ? 'Non è questa.' : 'Not this one.'}</b> ${it ? 'Prova ancora.' : 'Try again.'}`;
      }
    });
  }
}

// A copy button on everything you type.
for (const pre of document.querySelectorAll('pre')) {
  const text = pre.textContent.trim();
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy';
  button.textContent = it ? 'Copia' : 'Copy';
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = it ? 'Copiato' : 'Copied';
    } catch {
      getSelection().selectAllChildren(pre.querySelector('code'));
      button.textContent = it ? 'Selezionato: ora copialo' : 'Selected: now copy it';
    }
    setTimeout(() => { button.textContent = it ? 'Copia' : 'Copy'; }, 2500);
  });
  pre.append(button);
}

// Tick boxes on step lists. The browser remembers them, where it allows that.
const page = location.pathname.split('/').slice(-2).join('/');
document.querySelectorAll('.do > li').forEach((step, i) => {
  const key = `${page}#${i}`;
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.setAttribute('aria-label', it ? `Passo ${i + 1} fatto` : `Step ${i + 1} done`);
  try { box.checked = localStorage.getItem(key) === '1'; } catch {}
  box.addEventListener('change', () => { try { localStorage.setItem(key, box.checked ? '1' : '0'); } catch {} });
  (step.querySelector('p') || step).prepend(box);
});
