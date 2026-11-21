import { CreditProfile } from "@/types/credit";

import { buildCoachPrompt } from "./promptBuilder";

import { generateResponse } from "./gemini";

export async function generateCoach(
    profile: CreditProfile
) {

    const prompt =
        buildCoachPrompt(profile);

    const response =
        await generateResponse(prompt);

    return response;

}