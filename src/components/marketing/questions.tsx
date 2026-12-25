"use client";

import { ANALYTICS_EVENTS, FAQS } from "@/constants";
import { track } from "@/lib/analytics/client";

export function Questions() {
  return (
    <div className="questions">
      {FAQS.map(({ question, answer }) => (
        <details
          key={question}
          name="questions"
          onToggle={(event) => {
            if (event.currentTarget.open) {
              track(ANALYTICS_EVENTS.questionOpened, { question });
            }
          }}
        >
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
}
