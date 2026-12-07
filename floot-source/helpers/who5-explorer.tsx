// Índice pessoal-exploratório; não é o instrumento clínico oficial WHO-5.
export const VERSAO_MAPA_WHO5 = "exploratorio-v2-2026-11-27";
const MAPA_EIXOS = { disposicao: [1], energia: [6], sentido: [9], resiliencia: [3, 4], vinculos: [8] } as const;
type Eixo = keyof typeof MAPA_EIXOS;
const escalaParaPontos = (v: number) => Math.round(((Math.max(1, Math.min(5, v)) - 1) / 4) * 100);
export function calcularIndiceExploratorio(dados: { escalasPorPergunta: number[] | Record<number, number> }) {
  const { escalasPorPergunta } = dados;
  const eixos = {} as Record<Eixo, number | null>;
  for (const eixo of Object.keys(MAPA_EIXOS) as Eixo[]) {
   10	    const valores = MAPA_EIXOS[eixo].map((id) => Array.isArray(escalasPorPergunta) ? escalasPorPergunta[id - 1] : escalasPorPergunta[id])
   11	      .filter((v): v is number => Number.isFinite(v) && v >= 1 && v <= 5)
   12	      .map(escalaParaPontos);
   13	    if (!valores.length) { eixos[eixo] = null; continue; }
   14	    const base = Math.round(valores.reduce((a, b) => a + b, 0) / valores.length);
   15	    eixos[eixo] = base;
   16	  }
   17	  const valores = Object.values(eixos).filter((v): v is number => v !== null);
   18	  return { indiceGeral: valores.length ? Math.round(valores.reduce((a, b) => a + b, 0) / valores.length) : null, eixos,
   19	    aviso: "Este índice é apenas para reflexão pessoal-exploratória; não é avaliação clínica oficial da OMS/WHO-5 e não substitui atendimento profissional." };
   20	}