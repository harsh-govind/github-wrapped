import { FAQS } from "@/constants";

export function Questions() {
  return (
    <div className="questions">
      {FAQS.map(({ question, answer }) => (
        <details key={question} name="questions">
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
}
