// Marcador autoral e exploratório; não é instrumento clínico validado nem o WHO-5.
export const VERSAO_MAPA_AUTORRELATO = "autorrelato-v3-2026-12-09";
const MAPA_EIXOS = { disposicao: [1, 7, 9], energia: [3, 4, 8], sentido: [10], resiliencia: [2, 5], vinculos: [6] } as const;
type Eixo = keyof typeof MAPA_EIXOS;
const escalaParaPontos = (v: number, pergunta: number) => {
  const valor = Math.max(1, Math.min(5, v));
  return Math.round((((pergunta === 2 ? 6 - valor : valor) - 1) / 4) * 100);
};
export function calcularIndiceExploratorio(dados: { escalasPorPergunta: number[] | Record<number, number> }) {
  const { escalasPorPergunta } = dados;
  const eixos = {} as Record<Eixo, number | null>;
  for (const eixo of Object.keys(MAPA_EIXOS) as Eixo[]) {
    const valores = MAPA_EIXOS[eixo].map((id) => {
      const valor = Array.isArray(escalasPorPergunta) ? escalasPorPergunta[id - 1] : escalasPorPergunta[id];
      return Number.isFinite(valor) && valor >= 1 && valor <= 5 ? escalaParaPontos(valor, id) : null;
    }).filter((v): v is number => v !== null);
    eixos[eixo] = valores.length ? Math.round(valores.reduce((a, b) => a + b, 0) / valores.length) : null;
  }
  const valores = Object.values(eixos).filter((v): v is number => v !== null);
  return {
    indiceGeral: valores.length ? Math.round(valores.reduce((a, b) => a + b, 0) / valores.length) : null,
    eixos,
    aviso: "Marcador autoral e exploratório, calculado a partir do autorrelato. Não é instrumento clínico validado, não diagnostica, não infere causas e não determina risco clínico.",
  };
}
