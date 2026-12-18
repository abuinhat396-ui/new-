// ===== TIME =====
const TIME_LIMIT = 5 * 60; // 5 phút = 300 giây

const quizBody  = document.getElementById("quizBody");
const submitBtn = document.getElementById("submitBtn");
const resetBtn  = document.getElementById("resetBtn");
const nextBtn   = document.getElementById("nextBtn");
const resultBox = document.getElementById("result");
const timerEl   = document.getElementById("timer");

// ===== Lấy test từ URL =====
const params = new URLSearchParams(window.location.search);
const testKey = params.get("test") || "test1";
const testData = window.TESTS?.[testKey];

// ===== Ds test =====
const testKeys = Object.keys(window.TESTS || {});
const currentIndex = testKeys.indexOf(testKey);
const nextKey = testKeys[currentIndex + 1] || null; // null nếu là bài cuối

if (!testData) {
    document.getElementById("quizTitle").textContent = "Không tìm thấy bài!";
    throw new Error("Test not found: " + testKey);
}

// ===== Tiêu đề =====
document.title = `${testData.title} - ${testData.subtitle}`;
document.getElementById("quizTitle").innerHTML =
    `<strong>${testData.title}</strong> ${testData.subtitle}`;

// ===== Render câu hỏi =====
const allQuestions = [];

testData.sections.forEach(section => {
    const h2 = document.createElement("h2");
    h2.textContent = section.heading;
    quizBody.appendChild(h2);

    const h3 = document.createElement("h3");
    h3.innerHTML = section.instruction;
    quizBody.appendChild(h3);

    if (section.audio) {
        const audioWrapper = document.createElement("div");
        audioWrapper.className = "audio-player";
        audioWrapper.innerHTML = `
            <div class="audio-title">
                🎧 ${section.audioTitle || "Listen to the audio"}
            </div>
            <audio id="audio-${section.heading.replace(/\s+/g, "-")}"
                   src="${section.audio}"
                   preload="metadata"></audio>
            <button type="button" class="audio-btn" data-audio="audio-${section.heading.replace(/\s+/g, "-")}">
                ▶️ Play
            </button>
        `;
        quizBody.appendChild(audioWrapper);
    }

    const ol = document.createElement("ol");
    section.questions.forEach(q => {
        const li = document.createElement("li");
        li.dataset.answer = q.answer;

          if (!Array.isArray(q.options)) {
        console.warn("Câu hỏi thiếu options:", q);
        return;
    }

        const letters = ["a", "b", "c", "d"];
        const buttonsHTML = q.options.map((opt, i) =>
            `<button type="button" data-option="${letters[i]}">${letters[i]}. ${opt}</button>`
        ).join("");

        li.innerHTML = `${q.text}<div class="answers">${buttonsHTML}</div>`;
        ol.appendChild(li);
        allQuestions.push(li);
    });
    quizBody.appendChild(ol);
});

// ===== Chọn đáp án =====
const userAnswers = {};

allQuestions.forEach((li, index) => {
    const buttons = li.querySelectorAll("button[data-option]");
    buttons.forEach(btn => {
        btn.addEventListener("click", () => {
            if (submitBtn.disabled) return;
            buttons.forEach(b => b.classList.remove("selected"));
            btn.classList.add("selected");
            userAnswers[index] = btn.dataset.option;
        });
    });
});

// ===== Submit & Reset =====

function submitQuiz(auto = false) {
    if (submitBtn.disabled) return;

    if (!auto) {
        const unanswered = [];
        allQuestions.forEach((li, i) => {
            if (!userAnswers[i]) unanswered.push(i + 1);
        });
        if (unanswered.length > 0) {
            const ok = confirm(
                `Bạn còn ${unanswered.length} câu chưa trả lời (câu ${unanswered.join(", ")}).\nVẫn nộp bài?`
            );
            if (!ok) return;
        }
    }

    stopTimer();

    document.querySelectorAll("audio").forEach(a => a.pause());

    let correct = 0;
    allQuestions.forEach((li, i) => {
        const correctAns = li.dataset.answer;
        const userAns = userAnswers[i];
        li.querySelectorAll("button[data-option]").forEach(btn => {
            btn.disabled = true;
            const opt = btn.dataset.option;
            if (opt === correctAns) btn.classList.add("correct");
            if (opt === userAns && userAns !== correctAns) btn.classList.add("wrong");
        });
        if (userAns === correctAns) correct++;
    });

    submitBtn.disabled = true;
    showResult(correct, allQuestions.length, auto);
    enableNextButton();
}

submitBtn.addEventListener("click", () => submitQuiz(false));

function showResult(correct, total, auto) {
    const percent = Math.round((correct / total) * 100);
    let msg = "", cls = "";

    if (percent >= 80)      { msg = `🎉 Xuất sắc! ${correct}/${total} (${percent}%)`; cls = "good"; }
    else if (percent >= 50) { msg = `👍 Khá tốt! ${correct}/${total} (${percent}%)`;   cls = "average"; }
    else                    { msg = `📚 Cần cố gắng! ${correct}/${total} (${percent}%)`; cls = "bad"; }

    if (auto) msg = "⏰ Hết giờ! " + msg;

    resultBox.textContent = msg;
    resultBox.className = `result show ${cls}`;
}

resetBtn.addEventListener("click", () => {
    if (!confirm("Bạn có chắc muốn làm lại từ đầu? Đồng hồ sẽ reset về 5 phút.")) return;

    for (const k in userAnswers) delete userAnswers[k];
    allQuestions.forEach(li => {
        li.querySelectorAll("button[data-option]").forEach(btn => {
            btn.classList.remove("selected", "correct", "wrong");
            btn.disabled = false;
        });
    });
    resultBox.className = "result";
    resultBox.textContent = "";
    submitBtn.disabled = false;
    document.querySelectorAll("audio").forEach(a => {
        a.pause();
        a.currentTime = 0;
    });
    document.querySelectorAll(".audio-btn").forEach(btn => {
        btn.textContent = "▶️ Play";
        btn.classList.remove("playing");
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
    startTimer();

    resetBtn.addEventListener("click", () => {
    if (!confirm("Bạn có chắc muốn làm lại từ đầu? Đồng hồ sẽ reset về 5 phút.")) return;

    // Khóa next khi reset
    if (nextBtn) {
        nextBtn.disabled = true;
        nextBtn.textContent = "Next Test →";
        nextBtn.classList.remove("btn-finish");
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
    startTimer();
});
});

// ===== ĐỒNG HỒ ĐẾM NGƯỢC =====
let timeLeft = TIME_LIMIT;
let timerInterval = null;

function formatTime(sec) {
    const m = Math.floor(sec / 60).toString().padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `⏱ ${m}:${s}`;
}

function updateTimerDisplay() {
    timerEl.textContent = formatTime(timeLeft);

    timerEl.classList.remove("warning", "danger");
    if (timeLeft <= 60) {
        timerEl.classList.add("danger");
    } else if (timeLeft <= 120) {
        timerEl.classList.add("warning");
    }
}

function startTimer() {
    timeLeft = TIME_LIMIT;
    updateTimerDisplay();

    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            submitQuiz(true); // tự động nộp
        }
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
}

// Bắt đầu khi vào trang
startTimer();

// ===== Nút Next Test =====
function enableNextButton() {
    if (!nextBtn) return;

    if (nextKey) {
        // Còn bài tiếp theo → kích hoạt nút
        nextBtn.disabled = false;
        nextBtn.textContent = "Next Test →";
    } else {
        // Đã là bài cuối → đổi thành "Finish" & về trang chủ
        nextBtn.disabled = false;
        nextBtn.textContent = "Finish →";
        nextBtn.classList.add("btn-finish");
    }
}

if (nextBtn) {
    nextBtn.addEventListener("click", () => {
        if (nextKey) {
            // Next bài
            window.location.href = `quiz.html?test=${nextKey}`;
        } else {
            // Hết bài → về trang chủ
            window.location.href = "index.html";
        }
    });
}

// ===== Xử lý audio player =====
document.querySelectorAll(".audio-btn").forEach(btn => {
    const audio = document.getElementById(btn.dataset.audio);
    if (!audio) return;

    // Audio hết → reset nút về Play
    audio.addEventListener("ended", () => {
        btn.textContent = "▶️ Play";
        btn.classList.remove("playing");
    });

    // Audio dừng → đổi nút về Play
    audio.addEventListener("pause", () => {
        if (!audio.ended) {
            btn.textContent = "▶️ Play";
            btn.classList.remove("playing");
        }
    });

    // Audio chạy → đổi nút thành Pause
    audio.addEventListener("play", () => {
        btn.textContent = "⏸ Pause";
        btn.classList.add("playing");
    });

    // Click → toggle
    btn.addEventListener("click", () => {
        if (audio.paused) {
            audio.play();
        } else {
            audio.pause();
        }
    });
});