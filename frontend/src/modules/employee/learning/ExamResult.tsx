type Feedback = {
  summary?: string; mistakes?: string[]; study_recommendations?: string[];
  source_citation?: string | null; recommended_block_id?: string | null;
};
export type Result = Feedback & {
  passed?: boolean | null; score?: number | null; attempts_left?: number; ai_feedback?: Feedback;
};

export function ExamResult({ result, employee }: { result: Result; employee: string }) {
  const feedback = result.ai_feedback ?? result;
  const block = feedback.recommended_block_id ?? result.recommended_block_id;
  return <div className="hint" role="status">
    <b>{result.passed ? "Зачтено" : "Не зачтено"}</b>
    {result.score != null && <p>Баллы · {result.score}</p>}
    {feedback.summary && <p>{feedback.summary}</p>}
    {!!feedback.mistakes?.length && <><b>Ошибки</b><ul>{feedback.mistakes.map((m,i) => <li key={i}>{m}</li>)}</ul></>}
    {!!feedback.study_recommendations?.length && <><b>Что повторить</b><ul>{feedback.study_recommendations.map((m,i) => <li key={i}>{m}</li>)}</ul></>}
    {result.attempts_left != null && <p>Осталось попыток · {result.attempts_left}</p>}
    {feedback.source_citation && <p>Раздел для повторения · {feedback.source_citation}</p>}
    {block && <a className="textlink" href={"/employee?employee=" + encodeURIComponent(employee) + "#lesson/" + encodeURIComponent(block)}>Перейти к рекомендованному блоку</a>}
  </div>;
}
