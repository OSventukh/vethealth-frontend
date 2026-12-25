export const SUCCESS_MESSAGE = {};

export const ERROR_MESSAGE = {
	TITLE_MUST_BE_UNIQUE: "Такий заголовок вже існує",
	TOPIC_IMAGE_TAKEN:
		"Ця картинка вже належить іншій темі — оберіть або завантажте іншу",
	CONTRIBUTOR_IN_USE:
		"Цю людину вказано у статтях — спершу приберіть її звідти",
	TITLE_SHOULD_BE_NOT_EMPTY: "Заголовок не повинен бути пустим",
	SLUG_SHOULD_BE_UNIQUE: "URL адреса повина бути унікальною",
	PASSWORD_IS_NOT_MATCH:
		"Пароль повинен містити від 8 до 20 символів і щонайменше одну велику літеру та одну цифру",
	INCORRECT_EMAIL_OR_PASSWORD: "Невірний email або пароль",
} as const;
