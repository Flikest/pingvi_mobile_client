// components/ui/quiz/quiz.tsx
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const quizData = {
  title: 'Определение риск-профиля инвестора',
  description: 'Ответьте на вопросы, чтобы определить ваш риск-профиль',
  questions: [
    {
      text: 'Ваша реакция при падении портфеля на 20-25%?',
      answers: [
        { text: 'Паника, немедленно вывожу все деньги', score: 1 },
        { text: 'Переживаю, но остаюсь в инвестициях', score: 3 },
        { text: 'Спокойно покупаю ещё', score: 5 },
      ],
    },
    {
      text: 'На какой срок вы готовы инвестировать?',
      answers: [
        { text: 'Менее 1 года', score: 1 },
        { text: '1-3 года', score: 3 },
        { text: '5 и более лет', score: 5 },
      ],
    },
  ],
  profiles: [
    { name: 'Консервативный', minScore: 5, maxScore: 11, description: 'Сохранность капитала', strategies: ['Вклады', 'Облигации'] },
    { name: 'Умеренный', minScore: 12, maxScore: 18, description: 'Баланс', strategies: ['Акции', 'Облигации'] },
    { name: 'Агрессивный', minScore: 19, maxScore: 25, description: 'Высокий риск', strategies: ['Акции роста'] },
  ],
};

export const RiskProfileQuiz = () => {
  const [step, setStep] = React.useState('intro');
  const [currentQ, setCurrentQ] = React.useState(0);
  const [score, setScore] = React.useState(0);
  const [answers, setAnswers] = React.useState([]);

  const handleAnswer = (points) => {
    const newAnswers = [...answers, points];
    setAnswers(newAnswers);
    const total = newAnswers.reduce((a, b) => a + b, 0);
    setScore(total);

    if (currentQ + 1 >= quizData.questions.length) {
      setStep('result');
    } else {
      setCurrentQ(currentQ + 1);
    }
  };

  const getProfile = () => {
    return quizData.profiles.find(p => score >= p.minScore && score <= p.maxScore);
  };

  const reset = () => {
    setStep('intro');
    setCurrentQ(0);
    setScore(0);
    setAnswers([]);
  };

  if (step === 'intro') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{quizData.title}</Text>
        <Text style={styles.desc}>{quizData.description}</Text>
        <TouchableOpacity style={styles.button} onPress={() => setStep('quiz')}>
          <Text style={styles.buttonText}>Начать тест</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (step === 'quiz') {
    const q = quizData.questions[currentQ];
    return (
      <View style={styles.container}>
        <Text style={styles.counter}>{currentQ + 1} / {quizData.questions.length}</Text>
        <Text style={styles.question}>{q.text}</Text>
        {q.answers.map((a, i) => (
          <TouchableOpacity key={i} style={styles.answer} onPress={() => handleAnswer(a.score)}>
            <Text style={styles.answerText}>{a.text}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  }

  if (step === 'result') {
    const profile = getProfile();
    return (
      <View style={styles.container}>
        <Text style={styles.resultTitle}>Ваш профиль:</Text>
        <Text style={styles.profileName}>{profile?.name}</Text>
        <Text style={styles.score}>Баллы: {score}</Text>
        <TouchableOpacity style={styles.button} onPress={reset}>
          <Text style={styles.buttonText}>Пройти заново</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#000',
  },
  desc: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
  },
  button: {
    backgroundColor: '#000',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  counter: {
    fontSize: 14,
    color: '#2c7a6e',
    marginBottom: 20,
  },
  question: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 20,
    color: '#000',
  },
  answer: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  answerText: {
    fontSize: 15,
    color: '#222',
  },
  resultTitle: {
    fontSize: 14,
    color: '#2c7a6e',
    marginBottom: 10,
  },
  profileName: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#000',
  },
  score: {
    fontSize: 18,
    color: '#2c7a6e',
    marginBottom: 30,
  },
});
