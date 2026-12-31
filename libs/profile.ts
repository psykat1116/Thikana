// What visitors may see about a person. Email and saved places stay private.
export const publicProfile = {
  id: true,
  name: true,
  image: true,
  createdAt: true,
  about: true,
  work: true,
  livesIn: true,
  school: true,
  hobby: true,
  funFact: true,
  languages: true,
} as const;
