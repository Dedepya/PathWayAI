// hooks/useChat.ts
// Manages the AI chat state for the degree planning assistant.
// Uses OpenAI's API directly — swap the endpoint or model as needed.

import { useState, useCallback, useRef, useEffect } from "react";
import type { ChatMessage, RoadmapPlan } from "../types";

// Simple intent matching so the demo works without an API key.
// When you wire up OpenAI, remove this and use the fetch block below.
function getOfflineResponse(input: string, plan: RoadmapPlan): string {
  const q = input.toLowerCase();

  if (q.includes("faster") || q.includes("early") || q.includes("accelerat")) {
    return `Based on your current standing, there are a couple of realistic ways to speed things up.\n\nThe most practical option is taking one course during summer session — that alone can shave a full semester off your timeline and move graduation from May 2027 to December 2026. If you're willing to carry 18 credits in Spring, you could potentially finish even sooner, though that's a heavy load and worth discussing with Dr. Nguyen first.\n\nWant me to show you what a summer-accelerated plan would look like?`;
  }

  if (q.includes("alert") || q.includes("urgent") || q.includes("issue") || q.includes("problem")) {
    return `You have two things that need your attention right now.\n\nThe more urgent one is BIO 310 — it only runs in Spring and the registration window closes December 1st. There are still 8 seats in Section A (MWF 9am, Dr. Martinez), but that won't last. Missing this course pushes your graduation back by a full semester.\n\nThe second item is lower priority: MATH 405 has a hard prerequisite on MATH 301, which you're currently enrolled in. As long as you don't drop it, you'll be cleared to register for MATH 405 in the Spring.\n\nWant me to walk you through registering for BIO 310?`;
  }

  if (q.includes("gpa") || q.includes("grade") || q.includes("standing")) {
    return `Your cumulative GPA is 3.65, which puts you in solid shape. Looking at the trend — 3.7 your first semester, 3.5 in Spring, then back up to 3.8 — you've been consistently above a 3.5 since you started.\n\nAt your current trajectory, you're projecting somewhere between 3.62 and 3.68 at graduation. That keeps you on track for Dean's List consideration and makes you competitive for most graduate programs if that's a direction you're considering.\n\nIs there a specific semester you want to dig into?`;
  }

  if (q.includes("financial") || q.includes("aid") || q.includes("tuition") || q.includes("hope") || q.includes("pell")) {
    return `I can see you're currently receiving the HOPE Scholarship, which covers a significant portion of your in-state tuition at UGA. To keep it, you need to maintain a 3.0 cumulative GPA — you're well above that at 3.65, so no immediate concern there.\n\nIf you're thinking about a summer course to accelerate graduation, the main financial consideration is that HOPE doesn't cover summer at the same rate, so you'd be paying more out-of-pocket for those credits. It still often works out cheaper than an extra fall/spring semester, but worth running the numbers.\n\nWant me to help you think through the cost comparison?`;
  }

  if (q.includes("capstone") || q.includes("4800") || q.includes("4900")) {
    return `Your Capstone sequence is CS 4800 in Spring '25 followed by CS 4900 in Fall '25 — that's the standard two-semester project track. You'll want to have your team and project idea somewhat scoped before 4800 starts, since the first few weeks move fast.\n\nGiven that you're in AI and mobile development right now, you'd have some strong technical ground to build a compelling capstone project from. A lot of students doing the AI concentration have built things in computer vision or NLP for their capstone.\n\nDo you have a project direction in mind yet?`;
  }

  if (q.includes("register") || q.includes("enroll") || q.includes("sign up")) {
    const course = q.includes("bio") ? "BIO 310" : "the course you mentioned";
    return `To register for ${course}, you'd go through your university's student portal — at UGA that's Athena. I can't submit the registration directly, but I can make sure you have everything you need before you go in.\n\nFor BIO 310 specifically: your BIO 101 prerequisite is satisfied, and Section A (MWF 9–9:50am) has 8 seats remaining. Section B (TTh 2–3:15pm) has 12 seats if the morning doesn't work for your schedule.\n\nIs there anything blocking you from registering, or do you want to talk through which section fits your schedule better?`;
  }

  if (q.includes("advisor") || q.includes("dr. nguyen") || q.includes("appointment") || q.includes("meeting")) {
    return `Your assigned advisor is Dr. Sarah Nguyen. Her office hours are Tuesdays and Thursdays 1–3pm, and you can also request an appointment through the advising portal.\n\nGiven where you are in your degree, the two most useful things to bring to that meeting would be the BIO 310 registration situation and whether you want to formally explore the accelerated graduation option. Having a plan in hand makes those conversations a lot more productive.\n\nWant help putting together a quick summary you could bring to that meeting?`;
  }

  // Generic fallback that still sounds natural
  const fallbacks = [
    `That's a good thing to be thinking about at this stage. Based on your record so far — 56 credits in, 3.65 GPA, junior standing — you're in a genuinely strong position. Can you tell me a bit more about what specifically you're trying to figure out? I want to make sure I give you something actually useful rather than a generic answer.`,
    `I can look into that for you. Your academic profile gives me a pretty complete picture — CS major with an AI concentration, ${plan.semestersRemaining} semesters to go, graduating ${plan.graduationDate}. What's the context behind the question? That'll help me point you in the right direction.`,
    `Good question. The short answer depends a bit on what your priorities are for these last few semesters. Are you more focused on finishing strong GPA-wise, finishing as early as possible, or keeping room in your schedule for internships or research?`,
  ];

  return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}

interface UseChatOptions {
  plan: RoadmapPlan;
  apiKey?: string; // OpenAI API key — pass from env variable
}

export function useChat({ plan, apiKey }: UseChatOptions) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `Hey Deepya! I've gone through your transcript and degree requirements. You're 56 credits in and on track to graduate May 2027 — three semesters away.\n\nOne thing I want to flag right away: BIO 310 registration closes December 1st and it's Spring-only. That one's time-sensitive. Want to start there, or is there something else on your mind?`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const nudgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Proactive nudge after a few seconds of inactivity
  useEffect(() => {
    nudgeTimer.current = setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `nudge-${Date.now()}`,
          role: "assistant",
          content: `Also — BIO 310 has 8 seats left in Section A. Just a heads up since the deadline is coming up fast.`,
          timestamp: new Date().toISOString(),
        },
      ]);
    }, 5000);
    return () => {
      if (nudgeTimer.current) clearTimeout(nudgeTimer.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim()) return;

      // Cancel any pending nudge
      if (nudgeTimer.current) clearTimeout(nudgeTimer.current);

      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: text,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsTyping(true);

      try {
        let responseText: string;

        if (apiKey) {
          // Real OpenAI call — remove offline fallback when using this
          const systemPrompt = `You are an academic advisor AI assistant for Deepya Yarlagadda, a junior Computer Science student at the University of Georgia with an AI concentration. She has completed 56 of 120 required credits with a 3.65 GPA and is on track to graduate May 2027.

Current semester (Fall 2024): CS 4720, MATH 3670, CS 4475, CS 4365, ECON 2105.
Critical alert: BIO 310 is Spring-only, deadline December 1st, 8 seats left.
Her advisor is Dr. Sarah Nguyen.

Answer like a real, knowledgeable advisor — helpful, direct, and specific to her actual situation. Don't be generic. Reference her actual courses and standing when relevant.`;

          const res = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model: "gpt-4o-mini",
              messages: [
                { role: "system", content: systemPrompt },
                ...messages.map((m) => ({ role: m.role, content: m.content })),
                { role: "user", content: text },
              ],
              max_tokens: 400,
              temperature: 0.7,
            }),
          });

          const data = await res.json();
          responseText = data.choices?.[0]?.message?.content ?? "Sorry, I couldn't get a response. Try again?";
        } else {
          // Offline demo mode
          await new Promise((r) => setTimeout(r, 800 + Math.random() * 600));
          responseText = getOfflineResponse(text, plan);
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-${Date.now()}`,
            role: "assistant",
            content: responseText,
            timestamp: new Date().toISOString(),
          },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            role: "assistant",
            content: "Something went wrong on my end. Try sending that again.",
            timestamp: new Date().toISOString(),
          },
        ]);
      } finally {
        setIsTyping(false);
      }
    },
    [messages, plan, apiKey]
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return { messages, isTyping, sendMessage, clearMessages };
}
