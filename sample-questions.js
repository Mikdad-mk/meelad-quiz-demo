// Sample questions data for Meelad Quiz
// Run this script to populate the database with sample questions

const sampleQuestions = [
  // General Knowledge (4 questions)
  {
    title: "What is the capital of France?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "Paris" },
      { id: "opt2", label: "London" },
      { id: "opt3", label: "Berlin" },
      { id: "opt4", label: "Madrid" }
    ],
    correctAnswer: "opt1",
    category: "General Knowledge",
    order: 0,
    active: true
  },
  {
    title: "How many days are in a leap year?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "365" },
      { id: "opt2", label: "366" },
      { id: "opt3", label: "364" },
      { id: "opt4", label: "367" }
    ],
    correctAnswer: "opt2",
    category: "General Knowledge",
    order: 1,
    active: true
  },
  {
    title: "What is the largest planet in our solar system?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "Earth" },
      { id: "opt2", label: "Saturn" },
      { id: "opt3", label: "Jupiter" },
      { id: "opt4", label: "Neptune" }
    ],
    correctAnswer: "opt3",
    category: "General Knowledge",
    order: 2,
    active: true
  },
  {
    title: "What is the smallest country in the world?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "Monaco" },
      { id: "opt2", label: "Vatican City" },
      { id: "opt3", label: "Liechtenstein" },
      { id: "opt4", label: "San Marino" }
    ],
    correctAnswer: "opt2",
    category: "General Knowledge",
    order: 3,
    active: true
  },

  // Science & Technology (4 questions)
  {
    title: "What is the chemical symbol for water?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "H2O" },
      { id: "opt2", label: "CO2" },
      { id: "opt3", label: "NaCl" },
      { id: "opt4", label: "O2" }
    ],
    correctAnswer: "opt1",
    category: "Science & Technology",
    order: 4,
    active: true
  },
  {
    title: "What does CPU stand for?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "Central Processing Unit" },
      { id: "opt2", label: "Computer Processing Unit" },
      { id: "opt3", label: "Central Program Unit" },
      { id: "opt4", label: "Computer Program Unit" }
    ],
    correctAnswer: "opt1",
    category: "Science & Technology",
    order: 5,
    active: true
  },
  {
    title: "What is the speed of light in vacuum?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "300,000 km/s" },
      { id: "opt2", label: "150,000 km/s" },
      { id: "opt3", label: "450,000 km/s" },
      { id: "opt4", label: "600,000 km/s" }
    ],
    correctAnswer: "opt1",
    category: "Science & Technology",
    order: 6,
    active: true
  },
  {
    title: "Which programming language is known for web development?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "JavaScript" },
      { id: "opt2", label: "Assembly" },
      { id: "opt3", label: "Fortran" },
      { id: "opt4", label: "COBOL" }
    ],
    correctAnswer: "opt1",
    category: "Science & Technology",
    order: 7,
    active: true
  },

  // History & Culture (4 questions)
  {
    title: "Who painted the Mona Lisa?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "Leonardo da Vinci" },
      { id: "opt2", label: "Michelangelo" },
      { id: "opt3", label: "Picasso" },
      { id: "opt4", label: "Van Gogh" }
    ],
    correctAnswer: "opt1",
    category: "History & Culture",
    order: 8,
    active: true
  },
  {
    title: "In which year did World War II end?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "1945" },
      { id: "opt2", label: "1944" },
      { id: "opt3", label: "1946" },
      { id: "opt4", label: "1943" }
    ],
    correctAnswer: "opt1",
    category: "History & Culture",
    order: 9,
    active: true
  },
  {
    title: "Which ancient wonder was located in Egypt?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "Great Pyramid of Giza" },
      { id: "opt2", label: "Hanging Gardens" },
      { id: "opt3", label: "Colossus of Rhodes" },
      { id: "opt4", label: "Lighthouse of Alexandria" }
    ],
    correctAnswer: "opt1",
    category: "History & Culture",
    order: 10,
    active: true
  },
  {
    title: "Who wrote 'Romeo and Juliet'?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "William Shakespeare" },
      { id: "opt2", label: "Charles Dickens" },
      { id: "opt3", label: "Mark Twain" },
      { id: "opt4", label: "Jane Austen" }
    ],
    correctAnswer: "opt1",
    category: "History & Culture",
    order: 11,
    active: true
  },

  // Sports & Entertainment (4 questions)
  {
    title: "Which sport is played at Wimbledon?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "Tennis" },
      { id: "opt2", label: "Football" },
      { id: "opt3", label: "Basketball" },
      { id: "opt4", label: "Golf" }
    ],
    correctAnswer: "opt1",
    category: "Sports & Entertainment",
    order: 12,
    active: true
  },
  {
    title: "Who directed the movie 'Titanic'?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "James Cameron" },
      { id: "opt2", label: "Steven Spielberg" },
      { id: "opt3", label: "Martin Scorsese" },
      { id: "opt4", label: "Christopher Nolan" }
    ],
    correctAnswer: "opt1",
    category: "Sports & Entertainment",
    order: 13,
    active: true
  },
  {
    title: "How many players are on a basketball team?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "5" },
      { id: "opt2", label: "6" },
      { id: "opt3", label: "7" },
      { id: "opt4", label: "8" }
    ],
    correctAnswer: "opt1",
    category: "Sports & Entertainment",
    order: 14,
    active: true
  },
  {
    title: "Which country won the FIFA World Cup in 2018?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "France" },
      { id: "opt2", label: "Germany" },
      { id: "opt3", label: "Brazil" },
      { id: "opt4", label: "Argentina" }
    ],
    correctAnswer: "opt1",
    category: "Sports & Entertainment",
    order: 15,
    active: true
  },

  // Current Affairs (4 questions)
  {
    title: "What is the currency of Japan?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "Yen" },
      { id: "opt2", label: "Won" },
      { id: "opt3", label: "Yuan" },
      { id: "opt4", label: "Baht" }
    ],
    correctAnswer: "opt1",
    category: "Current Affairs",
    order: 16,
    active: true
  },
  {
    title: "Which company owns WhatsApp?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "Meta" },
      { id: "opt2", label: "Google" },
      { id: "opt3", label: "Microsoft" },
      { id: "opt4", label: "Apple" }
    ],
    correctAnswer: "opt1",
    category: "Current Affairs",
    order: 17,
    active: true
  },
  {
    title: "What is the capital of Australia?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "Sydney" },
      { id: "opt2", label: "Melbourne" },
      { id: "opt3", label: "Canberra" },
      { id: "opt4", label: "Perth" }
    ],
    correctAnswer: "opt3",
    category: "Current Affairs",
    order: 18,
    active: true
  },
  {
    title: "Which year did the COVID-19 pandemic begin globally?",
    subtitle: "Select only one",
    options: [
      { id: "opt1", label: "2019" },
      { id: "opt2", label: "2020" },
      { id: "opt3", label: "2021" },
      { id: "opt4", label: "2018" }
    ],
    correctAnswer: "opt2",
    category: "Current Affairs",
    order: 19,
    active: true
  }
];

// To use this data, you can:
// 1. Copy the questions and add them manually through the admin panel
// 2. Or create a script to insert them into the database

console.log("Sample questions ready! Total questions:", sampleQuestions.length);
console.log("Categories:", [...new Set(sampleQuestions.map(q => q.category))]);

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = sampleQuestions;
}
