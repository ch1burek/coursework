/**
 * Перетворює помилки Prisma на повідомлення, які можна показати користувачу.
 *
 * Серверні дії не повинні «вибухати» у глобальний error.tsx через тимчасовий
 * збій бази чи гонку на унікальному індексі — краще повернути зрозумілий текст.
 */

const DEFAULT_MESSAGE = "Не вдалося виконати дію. Спробуйте ще раз.";

const CODE_MESSAGES: Record<string, string> = {
  P2002: "Такий запис уже існує",
  P2003: "Запис використовується іншими даними",
  P2025: "Запис не знайдено",
  P1000: "Немає доступу до бази даних",
  P1001: "База даних тимчасово недоступна. Спробуйте ще раз",
  P1002: "База даних не відповідає. Спробуйте ще раз",
  P1008: "Перевищено час очікування бази даних. Спробуйте ще раз",
  P1017: "З'єднання з базою даних закрито. Спробуйте ще раз",
};

const INITIALIZATION_MESSAGE =
  "База даних тимчасово недоступна. Спробуйте ще раз";

function prismaErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") {
    return undefined;
  }

  const code = (error as { code?: unknown }).code;

  return typeof code === "string" && /^P\d{4}$/.test(code) ? code : undefined;
}

function errorName(error: unknown): string | undefined {
  if (!error || typeof error !== "object") {
    return undefined;
  }

  const name = (error as { name?: unknown }).name;

  return typeof name === "string" ? name : undefined;
}

export function actionErrorMessage(
  error: unknown,
  fallback = DEFAULT_MESSAGE
): string {
  const code = prismaErrorCode(error);

  if (code) {
    return CODE_MESSAGES[code] ?? fallback;
  }

  if (errorName(error) === "PrismaClientInitializationError") {
    return INITIALIZATION_MESSAGE;
  }

  return fallback;
}

/**
 * Логує лише безпечні метадані (ім'я та код), без тексту помилки,
 * у якому Prisma може показати деталі підключення.
 */
export function logActionError(scope: string, error: unknown) {
  const code = prismaErrorCode(error);
  const name = errorName(error) ?? "Error";

  console.error(`[action:${scope}] ${name}${code ? ` (${code})` : ""}`);
}
