// Домен: аутентификация и профиль пользователя

export type UserProfile = {
  id: string;
  name: string;
  avatar: string;
  email: string;
  password: string;
  user_since: string;
};

export type UserSettings = {
  user_id: string;
  device: string;
};

export type UserSession = {
  city: string;
  country: string;
  time: string;
  country_img_url: string;
  device: string;
  ip: string;
};

export type Sessions = {
  active: UserSession[];
  this_device: UserSession;
};
