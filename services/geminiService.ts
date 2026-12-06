// The original build called Gemini from the browser with an API key. A key can't live in a published page,
// so messages are now generated locally — swap this for a server-side call if you want AI messages back.
const LINES = [
  'Your contribution is changing the world, one UnionCoin at a time.',
  'Every deployment you fund puts real help in real hands. Thank you, Hero.',
  'Generosity compounds — the impact you started today keeps travelling.',
  'You showed up for people who needed it most. That is what a Hero does.',
];
export const getMotivationalMessage = async (userName: string, impactAmount: number): Promise<string> => {
  const i = Math.abs(Math.floor(impactAmount) + userName.length) % LINES.length;
  return LINES[i];
};
