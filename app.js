const byId = id => document.getElementById(id);
const storageKey = 'winter-sotka-27';
const titles = [
  'Стартовая проба', 'Вспомни правило', 'Проверь догадку', 'Каникулы!',
  'Примени на практике', 'Вернись к сложному', 'День для себя',
  'Объясни решение', 'Закрепи навык', 'Зимняя пауза', 'Финальная проверка'
];
const studyDays = [0, 1, 2, 4, 5, 7, 8, 10];
const noteSubjects = ['ru', 'bio', 'chem', 'phy'];
let saved = {};
try {
  const snapshot = JSON.parse(localStorage.getItem(storageKey));
  if (snapshot && typeof snapshot === 'object' && !Array.isArray(snapshot)) saved = snapshot;
} catch { /* The calendar also works with browser storage turned off. */ }

let exam = saved.exam === 'ege' ? 'ege' : 'oge';
let subject = saved.subject ?? (saved.picks?.length === 1 ? saved.picks[0] : null);
let day = 0;
const panel = byId('panel');
const dayGrid = byId('days');
const inside = byId('inside');
const subjectInputs = [...byId('choices').querySelectorAll('input')];

function remember() {
  saved.exam = exam;
  saved.subject = subject;
  saved.picks = subject ? [subject] : [];
  try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch {}
}

// Older calendars stored one set of results per combination of subjects.
function subjectRecord() {
  const key = exam + '-' + subject;
  const result = saved[key] ??= {};
  for (const [group, days] of Object.entries(saved)) {
    const [groupExam, ...ids] = group.split('-');
    if (groupExam !== exam || ids.length < 2 || !ids.includes(subject)) continue;
    for (const [index, answers] of Object.entries(days)) {
      if (result[index] || !answers) continue;
      if (!studyDays.includes(Number(index))) result[index] = {};
      else if (typeof answers[subject] === 'boolean') result[index] = { [subject]: answers[subject] };
    }
  }
  return result;
}

function externalLink(href, label) {
  const link = document.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = label;
  return link;
}

function updateProgress(done) {
  const count = titles.filter((_, index) => done[index]).length;
  byId('progress').textContent = 'Пройдено ' + count + ' из ' + titles.length;
  for (const [index, button] of Array.from(dayGrid.children).entries()) {
    button.classList.toggle('complete', !!done[index]);
    button.querySelector('.day-status').hidden = !done[index];
  }

  const reward = byId('reward');
  reward.replaceChildren();
  if (count !== titles.length) return;
  const [name, , , topic] = subjects[subject];
  reward.innerHTML = '<h2>Твои подарки</h2><p></p><p></p>';
  reward.children[1].textContent = 'Старт — ' + Number(done[0][subject]) + ' из 1. Финал — ' + Number(done[10][subject]) + ' из 1.';
  reward.children[2].textContent = done[10][subject]
    ? 'В финале все ответы верны. Выбери в чек-листе следующую незнакомую тему.'
    : 'Вернись к теме: ' + topic + '.';
  reward.append(externalLink('pdf/' + exam + '-' + subject + '.pdf', name + ' (PDF)'));
  reward.insertAdjacentHTML('beforeend', '<p>Используй результат как отправную точку. За 40 минут с куратором узнай, где теряешь баллы, и получи персональный план подготовки.</p><a class="button button-blue" href="https://sotkaonline.ru/s/0uAqHDU8" target="_blank" rel="noopener">Получить бесплатную диагностику</a>');
}

function questionBlock(question, number, isReview) {
  const fieldset = document.createElement('fieldset');
  const legend = document.createElement('legend');
  const caption = document.createElement('small');
  caption.textContent = subjects[subject][0] + (isReview ? ' · повтор ошибки' : '');
  legend.append(caption, document.createElement('br'), question[0]);
  fieldset.append(legend);
  const rotation = (studyDays.indexOf(day) + number + (exam === 'ege' ? 2 : 1)) % 3;
  for (let position = 0; position < 3; position++) {
    const answerIndex = (rotation + position) % 3;
    const label = document.createElement('label');
    label.className = 'opt';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'question-' + number;
    radio.value = String(answerIndex);
    radio.required = true;
    const text = document.createElement('span');
    text.textContent = question[answerIndex + 1];
    label.append(radio, text);
    fieldset.append(label);
  }
  return fieldset;
}

function addQuiz(done) {
  const bank = questions[subject];
  const items = [bank[studyDays.indexOf(day)]];
  if (day === 5 || day === 8) {
    const missed = studyDays.find(index => index < day && done[index]?.[subject] === false);
    if (missed !== undefined) items.push(bank[studyDays.indexOf(missed)]);
  }
  inside.insertAdjacentHTML('beforeend', '<p>Ответь по памяти. Затем открой разбор и объясни решение своими словами.</p><form id="quiz" autocomplete="off"></form>');
  const form = byId('quiz');
  items.forEach((question, index) => form.append(questionBlock(question, index, index > 0)));
  form.insertAdjacentHTML('beforeend', '<button class="primary" type="submit">Проверить ответы</button>');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const answers = new FormData(form);
    items.forEach((question, index) => {
      const correct = answers.get('question-' + index) === '0';
      const feedback = document.createElement('p');
      feedback.className = 'feedback';
      feedback.textContent = (correct ? 'Верно. ' : 'Правильный ответ — ' + question[1] + '. ') + question[4];
      form.querySelectorAll('fieldset')[index].append(feedback);
      if (index === 0) done[day] ??= { [subject]: correct };
    });
    remember();
    updateProgress(done);
    for (const control of form.elements) control.disabled = true;
    form.insertAdjacentHTML('beforeend', '<p role="status">Первая попытка сохранена. Разбор можно перечитать.</p><div class="diag-inline"><h3>Хочешь больше уверенности на экзамене?</h3><p>За 40 минут с куратором выясни, какие темы стоит подтянуть, и получи бесплатный план подготовки.</p><a class="cta" href="https://sotkaonline.ru/s/0uAqHDU8" target="_blank" rel="noopener">Получить мой план</a></div>');
  }, { once: true });

  const [name, teacher, videoId] = subjects[subject];
  const resources = document.createElement('div');
  resources.className = 'resources';
  if (videoId) resources.append(externalLink('https://kinescope.io/' + videoId, name + ' · урок, ' + teacher));
  if (exam === 'ege' && noteSubjects.includes(subject)) resources.append(externalLink('pdf/notes-' + subject + '.pdf', 'Конспект · ' + name + ' (PDF)'));
  if (resources.childElementCount) {
    resources.insertAdjacentHTML('afterbegin', '<h3>Материалы «Сотки»</h3>');
    inside.append(resources);
  }
}

function openDay(index) {
  day = index;
  const done = subjectRecord();
  inside.replaceChildren();
  byId('day-meta').textContent = 'День ' + (day + 1) + ' · ' + (exam === 'oge' ? 'ОГЭ' : 'ЕГЭ');
  byId('day-title').textContent = titles[day];
  if (studyDays.includes(day)) {
    addQuiz(done);
  } else {
    inside.insertAdjacentHTML('beforeend', '<p>Сегодня можно закрыть учебники. Прогулка, кино или настольная игра — выбирай, как отдохнуть.</p><button class="primary" id="rest" type="button">Отметить выходной</button>');
    const restButton = byId('rest');
    const markRest = () => {
      restButton.disabled = true;
      restButton.textContent = 'Выходной отмечен';
    };
    if (done[day]) markRest();
    restButton.onclick = () => {
      done[day] = {};
      remember();
      updateProgress(done);
      markRest();
    };
  }
  panel.showModal();
  inside.scrollTop = 0;
}

function updateSelection() {
  if (!Object.hasOwn(subjects, subject) || (subject === 'geo' && exam === 'ege')) subject = null;
  byId('exam').querySelector('[value="' + exam + '"]').checked = true;
  for (const input of subjectInputs) {
    input.disabled = input.value === 'geo' && exam === 'ege';
    input.closest('label').hidden = input.disabled;
    input.checked = input.value === subject;
  }
  byId('calendar').hidden = !subject;
  if (subject) {
    byId('calendar-subject').textContent = subjects[subject][0];
    updateProgress(subjectRecord());
  } else {
    inside.replaceChildren();
    byId('reward').replaceChildren();
  }
}

titles.forEach((title, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = studyDays.includes(index) ? 'door' : 'door rest';
  button.setAttribute('aria-haspopup', 'dialog');
  button.innerHTML = '<span class="day-top"><small></small><span class="day-status" hidden><span class="sr-only">Пройдено</span></span></span><strong></strong>';
  button.querySelector('small').textContent = 'День ' + (index + 1);
  button.querySelector('strong').textContent = title;
  button.addEventListener('click', () => openDay(index));
  dayGrid.append(button);
});
panel.querySelector('.panel-close').onclick = () => panel.close();
panel.addEventListener('click', event => {
  if (event.target !== panel) return;
  const bounds = panel.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) panel.close();
});
panel.addEventListener('close', () => dayGrid.children[day].focus({ preventScroll: true }));
byId('choices').onchange = event => {
  subject = event.target.value;
  updateSelection();
  remember();
  const top = byId('calendar').getBoundingClientRect().top;
  if (top > window.innerHeight - 180 && !event.target.matches(':focus-visible')) {
    byId('calendar').scrollIntoView({ block: 'start' });
  }
};
byId('exam').onchange = event => {
  exam = event.target.value;
  updateSelection();
  remember();
};
updateSelection();
