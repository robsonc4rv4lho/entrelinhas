import superjson from "superjson";

export type Entry = {
  id: string;
  entryDate: string;
  dailyAnswers: number[];
  reflectionNote: string;
  who5Answers: number[] | null;
  who5RawScore: number | null;
   10	  who5PercentScore: number | null;
   11	  resultadoWho5: { indiceGeral: number | null; eixos: { disposicao: number | null; energia: number | null; sentido: number | null; resiliencia: number | null; vinculos: number | null }; aviso: string; dataCalculo?: string; versaoMapa?: string; versaoQuestionario?: string; questionSnapshot?: { title: string; scale: string[] }[] | null; tipoCalculo?: string } | null;
   12	};
   13	export type OutputType = {
   14	  entries: Entry[];
   15	  preferences: { reminderEnabled: boolean; reminderTime: string; timezone: string };
   16	};
   17	export const getWellbeingEntries = async (init?: RequestInit): Promise<OutputType> => {
   18	  const response = await fetch("/_api/wellbeing_entries", { method: "GET", credentials: "include", ...init });
   19	  const body = superjson.parse<OutputType | { error: string }>(await response.text());
   20	  if (!response.ok || "error" in body) throw new Error("error" in body ? body.error : "Não foi possível carregar seus registros.");
   21	  return body;
   22	};