import type { TutorRequest } from "@/lib/contracts";

/**
 * Contract interface reserved for the AI Tutor client to be implemented in a
 * subsequent phase.
 */
export interface TutorResponse {
  message: string;
  hintLevelUsed: number;
  generatedAt: string;
}

export interface TutorClient {
  ask(request: TutorRequest): Promise<TutorResponse>;
}
