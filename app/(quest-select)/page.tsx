import Link from 'next/link';
import { repository } from '@/lib/repository';

export default async function QuestSelectPage() {
  const levels = await repository.listLevels();

  return (
    <div className="w-full max-w-5xl mx-auto self-center flex flex-col">
      <header className="flex justify-between items-center mb-10">
        <div>
          <h2 className="text-3xl font-black text-[#1E1B4B] mb-1">Choose your Quest</h2>
          <p className="text-[#6366F1] font-medium">Select a level to initialize your knowledge challenge.</p>
        </div>
      </header>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {levels.map((level, index) => {
          // Format visually for the card badge, e.g. "LEVEL 1" or "LEVEL 01"
          const levelIdStr = level.id || '';
          const match = levelIdStr.match(/level(\d+)/);
          const levelNum = match ? match[1].padStart(2, '0') : String(index + 1).padStart(2, '0');

          return (
            <Link
              key={level.id || index}
              href={`/quest/${level.id || 'unknown'}`}
              className="bg-white p-8 rounded-[2rem] border-4 border-[#E0E7FF] flex flex-col hover:border-[#FCD34D] transition-colors cursor-pointer relative overflow-hidden group block"
            >
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-[#FCD34D] rounded-full opacity-10 group-hover:scale-150 transition-transform"></div>
              <div className="w-14 h-14 bg-[#FCD34D] rounded-2xl mb-6 flex items-center justify-center text-2xl">🔥</div>
              <h3 className="text-xl font-black text-[#1E1B4B] mb-2">{level.name}</h3>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <p className="text-sm text-[#475569] leading-relaxed">
                  Total Questions: <span className="font-bold text-[#1E1B4B]">{level.questionCount}</span>
                </p>
                {level.difficulty && (
                  <span className="px-2 py-0.5 bg-[#EEF2FF] text-[#4F46E5] text-[10px] font-bold rounded-md uppercase tracking-wider">
                    {level.difficulty}
                  </span>
                )}
                {level.duration && (
                  <span className="text-sm font-semibold text-[#6366F1] flex items-center gap-1">
                    ⏱ {level.duration}
                  </span>
                )}
              </div>
              
              <div className="grid grid-cols-2 gap-2 mb-6">
                {level.stats.map(stat => (
                  <div key={stat.name} className="flex justify-between items-center text-[10px] sm:text-xs p-2 rounded-lg bg-[#F9FAFB] border border-[#E0E7FF]">
                    <span className="text-[#475569] font-medium truncate pr-2" title={stat.name}>{stat.name}</span>
                    <span className="font-bold text-[#4F46E5] bg-[#E0E7FF] px-1.5 py-0.5 rounded-md">{stat.count}</span>
                  </div>
                ))}
              </div>

              <div className="mt-auto flex items-center justify-between pt-6 border-t border-[#E0E7FF]/50">
                <span className="px-3 py-1 bg-[#FEF3C7] text-[#92400E] text-[10px] font-bold rounded-full uppercase tracking-tighter">
                  LEVEL {levelNum}
                </span>
                <span className="text-[#4F46E5] font-black flex items-center gap-1"> 
                  START <span className="text-xl">→</span> 
                </span>
              </div>
            </Link>
          );
        })}

        {levels.length === 0 && (
          <div className="col-span-1 md:col-span-2 text-center py-12 text-[#475569]">
            No levels found. Please make sure the JSON files exist in the data/ folder.
          </div>
        )}
      </div>
    </div>
  );
}
