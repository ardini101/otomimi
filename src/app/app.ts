import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ONOMATOPOEIA_DATA, Onomatopoeia } from './data/onomatopoeia.data';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [RouterOutlet, FormsModule],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('otomimi');
  onomatopoeiaList = ONOMATOPOEIA_DATA;

  private currentAudio: HTMLAudioElement | null = null;

  getImagePath(word: Onomatopoeia): string {
    const slug = word.id === 1 ? 'wanwan' : word.romaji.toLowerCase().replace(/\s+/g, '-');

    return `images/mimi/${String(word.id).padStart(2, '0')}_${slug}.png`;
  }

  get totalGiongo() {
    return this.onomatopoeiaList.filter((word) => word.category === 'Giongo').length;
  }

  get totalGitaigo() {
    return this.onomatopoeiaList.filter((word) => word.category === 'Gitaigo').length;
  }

  searchText = '';
  selectedCategory = 'Semua';
  selectedSubCategory = 'Semua';
  selectedWord: Onomatopoeia | null = null;

  searchPerformed = false;

  openSubMenu: 'Giongo' | 'Gitaigo' | null = null;

  showDictionary = false;

  get relatedWords(): Onomatopoeia[] {
    if (!this.selectedWord) {
      return [];
    }

    return this.onomatopoeiaList.filter(
      (word) =>
        word.id !== this.selectedWord!.id &&
        word.category === this.selectedWord!.category &&
        word.subCategory === this.selectedWord!.subCategory,
    );
  }

  get filteredWords() {
    const search = this.searchText.toLowerCase().trim().replace(/\s+/g, '');

    return this.onomatopoeiaList.filter((word) => {
      const japanese = word.japanese.toLowerCase().replace(/\s+/g, '');
      const romaji = word.romaji.toLowerCase().replace(/\s+/g, '');
      const malayMeaning = word.malayMeaning.toLowerCase();
      const description = word.description.toLowerCase();

      const matchesSearch =
        search.length >= 3 &&
        (japanese.startsWith(search) ||
          romaji.startsWith(search) ||
          malayMeaning.split(/\s+/).some((meaning) => meaning.startsWith(search)) ||
          description.split(/\s+/).some((word) => word.startsWith(search)));
      const matchesCategory =
        this.selectedCategory === 'Semua' || word.category === this.selectedCategory;

      const matchesSubCategory =
        this.selectedSubCategory === 'Semua' || word.subCategory === this.selectedSubCategory;

      return matchesSearch && matchesCategory && matchesSubCategory;
    });
  }

  get groupedWords(): { subCategory: string; words: Onomatopoeia[] }[] {
    const groups = new Map<string, Onomatopoeia[]>();

    this.filteredWords.forEach((word) => {
      const category = word.subCategory;

      if (!groups.has(category)) {
        groups.set(category, []);
      }

      groups.get(category)!.push(word);
    });

    return Array.from(groups, ([subCategory, words]) => ({
      subCategory,
      words,
    }));
  }

  get sortedWords(): Onomatopoeia[] {
    return [...this.onomatopoeiaList].sort((a, b) =>
      a.romaji.localeCompare(b.romaji, 'en', {
        sensitivity: 'base',
      }),
    );
  }

  get featuredWords() {
    const featuredIds = [1, 31, 45];

    return this.onomatopoeiaList.filter((word) => featuredIds.includes(word.id));
  }

  get availableSubCategories(): string[] {
    return [
      ...new Set(
        this.onomatopoeiaList
          .filter(
            (word) => this.selectedCategory === 'Semua' || word.category === this.selectedCategory,
          )
          .map((word) => word.subCategory),
      ),
    ];
  }

  selectWord(word: Onomatopoeia): void {
    this.selectedWord = word;

    // Kosongkan ruangan carian
    this.searchText = '';
    this.searchPerformed = false;

    // Scroll ke kad paparan perkataan
    setTimeout(() => {
      document.querySelector('.word-detail')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 100);
  }

  showAllWords(): void {
    this.selectedCategory = 'Semua';
    this.selectedSubCategory = 'Semua';
    this.selectedWord = null;
    this.searchText = '';
    this.openSubMenu = null;
    this.showDictionary = true;

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  goHome() {
    const alreadyOnHome =
      this.selectedCategory === 'Semua' && !this.showDictionary && !this.selectedWord;

    this.selectedCategory = 'Semua';
    this.selectedSubCategory = 'Semua';
    this.selectedWord = null;
    this.searchText = '';
    this.showDictionary = false;
    this.openSubMenu = null;

    if (alreadyOnHome) {
      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    } else {
      window.scrollTo(0, 0);
    }
  }

  goToQuiz() {
    this.selectedCategory = 'Semua';
    this.selectedSubCategory = 'Semua';
    this.selectedWord = null;
    this.searchText = '';
    this.showDictionary = false;
    this.openSubMenu = null;

    this.startQuiz();

    setTimeout(() => {
      document.getElementById('quiz')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 100);
  }

  closeQuiz() {
    this.quizQuestions = [];
    this.quizOptions = [];
    this.quizIndex = 0;
    this.quizScore = 0;
    this.selectedAnswer = null;
    this.quizFinished = false;

    this.goHome();
  }

  searchWords(): void {
    this.showDictionary = false;
    this.openSubMenu = null;
    this.searchPerformed = true;

    if (this.searchText.trim() === '') {
      this.selectedWord = null;
      this.selectedCategory = 'Semua';
      this.selectedSubCategory = 'Semua';
      this.searchPerformed = false;
      return;
    }

    this.selectedCategory = 'Semua';
    this.selectedSubCategory = 'Semua';

    const results = this.filteredWords;

    if (results.length > 0) {
      const word = results[0];

      this.selectWord(word);
    } else {
      this.selectedWord = null;
    }
  }

  speakJapanese(text: string): void {
    const word = this.onomatopoeiaList.find((item) => item.japanese === text);

    if (!word) return;

    // Dua fail pertama mempunyai nombor yang bertukar
    const fileNumber = word.id === 1 ? 2 : word.id === 2 ? 1 : word.id;

    // Kebanyakan nama fail menggunakan perkataan pertama sahaja
    // Kecuali ID 21, 22 dan 23 yang menggunakan kedua-dua perkataan
    const fileStem = [21, 22, 23].includes(word.id)
      ? word.romaji.toLowerCase()
      : word.romaji.split(' ')[0].toLowerCase();

    const fileName = `${fileNumber} ${fileStem}.m4a.mp4`;

    const audioPath = `audio-otomimi/${encodeURIComponent(fileName)}`;

    // Hentikan audio sebelumnya jika masih dimainkan
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
    }

    // Mainkan rakaman audio
    this.currentAudio = new Audio(audioPath);

    this.currentAudio.play().catch((error) => {
      console.error('Audio tidak dapat dimainkan:', error);
    });
  }

  // QUIZ VARIABLES
  quizQuestions: Onomatopoeia[] = [];
  quizOptions: string[] = [];
  quizIndex = 0;
  quizScore = 0;
  selectedAnswer: string | null = null;
  quizFinished = false;

  // START QUIZ
  startQuiz() {
    this.quizQuestions = [...this.onomatopoeiaList].sort(() => Math.random() - 0.5).slice(0, 3);

    this.quizIndex = 0;
    this.quizScore = 0;
    this.selectedAnswer = null;
    this.quizFinished = false;

    this.generateQuizOptions();
  }

  // GENERATE ANSWER OPTIONS
  generateQuizOptions() {
    const currentQuestion = this.quizQuestions[this.quizIndex];

    const wrongAnswers = this.onomatopoeiaList
      .filter((word) => word.id !== currentQuestion.id)
      .map((word) => word.malayMeaning)
      .filter((meaning, index, self) => self.indexOf(meaning) === index)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);

    this.quizOptions = [currentQuestion.malayMeaning, ...wrongAnswers].sort(
      () => Math.random() - 0.5,
    );
  }

  // CHECK ANSWER
  answerQuiz(answer: string) {
    if (this.selectedAnswer !== null) return;

    this.selectedAnswer = answer;

    if (answer === this.quizQuestions[this.quizIndex].malayMeaning) {
      this.quizScore++;
    }
  }

  // NEXT QUESTION
  nextQuizQuestion() {
    this.quizIndex++;
    this.selectedAnswer = null;

    if (this.quizIndex < this.quizQuestions.length) {
      this.generateQuizOptions();
    } else {
      this.quizFinished = true;
    }
  }
}
