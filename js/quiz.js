/* ==========================================================================
   quiz.js
   Multiple-choice animal quiz: data + a small self-contained controller
   that renders into a host element and reports results via callbacks.
   ========================================================================== */

const QUIZ_QUESTIONS = [
  { q: "What animal says MEOW?", options: ["🐶 Dog", "🐱 Cat", "🦁 Lion"], correct: 1 },
  { q: "What animal says WOOF WOOF?", options: ["🐱 Cat", "🐧 Penguin", "🐶 Dog"], correct: 2 },
  { q: "What animal says ROAR?", options: ["🦁 Lion", "🐰 Rabbit", "🐮 Cow"], correct: 0 },
  { q: "What animal says MOO?", options: ["🐮 Cow", "🐵 Monkey", "🐻 Bear"], correct: 0 },
  { q: "Which animal has a very long trunk?", options: ["🐘 Elephant", "🐱 Cat", "🐧 Penguin"], correct: 0 },
  { q: "Which animal has a very long neck?", options: ["🐻 Bear", "🦒 Giraffe", "🐰 Rabbit"], correct: 1 },
  { q: "Which animal loves to eat bananas?", options: ["🐵 Monkey", "🐧 Penguin", "🐮 Cow"], correct: 0 },
  { q: "Which animal has black and white fur and eats bamboo?", options: ["🐯 Tiger", "🐼 Panda", "🐶 Dog"], correct: 1 },
  { q: "Which animal has orange fur with black stripes?", options: ["🐯 Tiger", "🐘 Elephant", "🐰 Rabbit"], correct: 0 },
  { q: "Which animal has very long ears and hops?", options: ["🐰 Rabbit", "🐮 Cow", "🦒 Giraffe"], correct: 0 },
  { q: "Which animal lives at the icy South Pole?", options: ["🐵 Monkey", "🐧 Penguin", "🐯 Tiger"], correct: 1 },
  { q: "Which animal is known as the King of the Jungle?", options: ["🐰 Rabbit", "🐧 Penguin", "🦁 Lion"], correct: 2 },
  { q: "Which animal sleeps a lot and loves honey?", options: ["🐻 Bear", "🐱 Cat", "🦒 Giraffe"], correct: 0 },
  { q: "Which animal has big floppy ears and gray skin?", options: ["🐘 Elephant", "🐶 Dog", "🐼 Panda"], correct: 0 },
  { q: "Which animal gives us milk on a farm?", options: ["🐮 Cow", "🐯 Tiger", "🐧 Penguin"], correct: 0 },
  { q: "Which animal swims but cannot fly, even though it's a bird?", options: ["🦁 Lion", "🐧 Penguin", "🐰 Rabbit"], correct: 1 },
  { q: "Which animal purrs when it's happy?", options: ["🐱 Cat", "🐮 Cow", "🐘 Elephant"], correct: 0 },
  { q: "Which animal wags its tail when excited?", options: ["🦒 Giraffe", "🐶 Dog", "🐼 Panda"], correct: 1 },
  { q: "Which animal has a curly tail and loves to climb trees?", options: ["🐵 Monkey", "🐮 Cow", "🐧 Penguin"], correct: 0 },
  { q: "Which animal has black stripes and is a big cat?", options: ["🐯 Tiger", "🐰 Rabbit", "🐧 Penguin"], correct: 0 },
  { q: "Which animal has short legs and waddles when it walks?", options: ["🦒 Giraffe", "🐧 Penguin", "🐯 Tiger"], correct: 1 },
  { q: "Which animal has a fluffy tail like a cotton ball?", options: ["🐰 Rabbit", "🐘 Elephant", "🦁 Lion"], correct: 0 },
  { q: "Which animal is the tallest land animal in the world?", options: ["🐻 Bear", "🦒 Giraffe", "🐱 Cat"], correct: 1 },
];

const QuizMode = (() => {
  let host = null;
  let order = [];
  let idx = 0;
  let score = 0;
  let answered = false;
  let onFinish = null;
  let onAnswer = null; // (correct:boolean) => void, for star / sound callbacks

  function shuffledIndices(n) {
    const arr = Array.from({ length: n }, (_, i) => i);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function init(hostEl, callbacks = {}) {
    host = hostEl;
    onFinish = callbacks.onFinish || (() => {});
    onAnswer = callbacks.onAnswer || (() => {});
  }

  function start(questionCount = 10) {
    const n = Math.min(questionCount, QUIZ_QUESTIONS.length);
    order = shuffledIndices(QUIZ_QUESTIONS.length).slice(0, n);
    idx = 0;
    score = 0;
    render();
  }

  function currentQuestion() {
    return QUIZ_QUESTIONS[order[idx]];
  }

  function render() {
    if (idx >= order.length) {
      onFinish(score, order.length);
      return;
    }
    answered = false;
    const q = currentQuestion();
    host.innerHTML = "";

    const progress = document.createElement("div");
    progress.className = "quiz-progress";
    progress.textContent = `Question ${idx + 1} of ${order.length}`;
    host.appendChild(progress);

    const qEl = document.createElement("h3");
    qEl.className = "quiz-question";
    qEl.textContent = q.q;
    host.appendChild(qEl);

    const optsWrap = document.createElement("div");
    optsWrap.className = "quiz-options";
    q.options.forEach((opt, i) => {
      const btn = document.createElement("button");
      btn.className = "quiz-option-btn";
      btn.type = "button";
      btn.textContent = opt;
      btn.setAttribute("aria-label", opt);
      btn.addEventListener("click", () => selectOption(i, btn, optsWrap, q));
      optsWrap.appendChild(btn);
    });
    host.appendChild(optsWrap);

    const feedback = document.createElement("div");
    feedback.className = "quiz-feedback";
    feedback.setAttribute("aria-live", "polite");
    host.appendChild(feedback);
  }

  function selectOption(i, btn, optsWrap, q) {
    if (answered) return;
    answered = true;
    const correct = i === q.correct;
    if (correct) score++;
    [...optsWrap.children].forEach((b, bi) => {
      b.disabled = true;
      if (bi === q.correct) b.classList.add("correct");
      else if (bi === i) b.classList.add("incorrect");
    });
    const feedback = host.querySelector(".quiz-feedback");
    feedback.textContent = correct ? "Excellent! ⭐" : "Try Again! 😊";
    feedback.className = "quiz-feedback " + (correct ? "is-correct" : "is-incorrect");
    onAnswer(correct);
    setTimeout(() => {
      idx++;
      render();
    }, 1200);
  }

  return { init, start, get totalQuestions() { return QUIZ_QUESTIONS.length; } };
})();
