const subjectsRepository = require('../repositories/subjectsRepository');
const materialsRepository = require('../repositories/materialsRepository');
const quizzesRepository = require('../repositories/quizzesRepository');

/**
 * Data for the home page: subject catalog with approved material counts plus
 * real database totals (no fake statistics).
 */
async function getHomeData() {
  const subjects = await subjectsRepository.listWithMaterialCounts();
  const materials = await materialsRepository.countApproved();
  const subjectsCount = await subjectsRepository.count();
  const quizzes = await quizzesRepository.count();

  return {
    subjects: subjects.map((s) => ({
      id: s.id,
      code: s.code,
      name: s.name,
      material_count: Number(s.material_count) || 0
    })),
    stats: { materials, subjects: subjectsCount, quizzes }
  };
}

module.exports = { getHomeData };
