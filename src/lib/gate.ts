/** Deixa rodar no máximo `max` tarefas ao mesmo tempo; as outras esperam a vez. */
export function gate(max: number) {
  let running = 0;
  const waiting: (() => void)[] = [];
  return async <T>(task: () => PromiseLike<T>): Promise<T> => {
    if (running >= max) await new Promise<void>((resolve) => waiting.push(resolve));
    else running++;
    try {
      return await task();
    } finally {
      const next = waiting.shift();
      if (next) next(); // a vaga passa direto para o próximo
      else running--;
    }
  };
}
