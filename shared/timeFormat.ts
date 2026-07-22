import dayjs from 'dayjs';
import 'dayjs/locale/ru';

// Устанавливаем русский язык для дат
dayjs.locale('ru');

export const formatMessageTime = (unixTimeStr: string) => {
    if (!unixTimeStr) return "";
    
    // Превращаем строку в число. 
    // Если на сервере время в секундах, умножаем на 1000. 
    // Если Date.now().toString() — оставляем как есть.
    let timestamp = parseInt(unixTimeStr, 10);
    if (unixTimeStr.length === 10) {
        timestamp = timestamp * 1000;
    }

    const messageDate = dayjs(timestamp);
    const today = dayjs();

    // Сегодня: 14:30
    if (messageDate.isSame(today, 'day')) {
        return messageDate.format('HH:mm');
    }
    
    // В этом году: 22 июл 14:30
    if (messageDate.isSame(today, 'year')) {
        return messageDate.format('D MMM HH:mm');
    }

    // Прошлые года: 22.07.24 14:30
    return messageDate.format('DD.MM.YY HH:mm');
};
