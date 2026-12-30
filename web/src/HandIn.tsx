// For students who do not use GitHub yet: they put a zip in their Box folder, and find the clips and a note there.
import { useState } from 'preact/hooks';
import { lookInBox } from './api.js';
import { Play, Underline } from './Pen.js';
import { Spinner } from './Progress.js';
import { plural } from './words.js';

export function HandIn({ refresh }: { refresh: () => void }) {
  const [busy, setBusy] = useState(false);
  const [said, say] = useState('');
  const look = () => {
    setBusy(true); say('');
    lookInBox().then(({ found }) => { say(found ? `Found ${plural(found, 'new zip')}. Red Pen is starting now.` : 'Nothing new in Box.'); if (found) scrollTo({ top: 0, behavior: 'smooth' }); refresh(); }, (e: Error) => say(e.message)).finally(() => setBusy(false));
  };
  return (
    <>
    <section class="tries cheat">
      <div class="cheat-words">
        <h2>Did they build <Underline seed={9}>what you asked for?</Underline></h2>
        <div>
          <p>Put your assignment in Box, in the folder “What I asked for”, and name it after the project, such as “Maze game”. A PDF, a Word file or a text file is fine.</p>
          <p>Red Pen reads it before it marks a project with that name, tries each thing you asked for, and tells you which ones work, are broken or are missing. It also keeps a file called “Who to see first” in your Box.</p>
        </div>
      </div>
    </section>
    <section class="tries cheat">
      <div class="cheat-words">
        <h2>No GitHub yet? <Underline seed={5}>Use Box.</Underline></h2>
        <div>
          <p>A student puts a zip of their project in their own Box folder. Red Pen marks it, and puts the clips and a note for them back in that folder. When they add a new zip, it does the same clicks again.</p>
          <button class="key" disabled={busy} onClick={look}><span class="cap">{busy ? <Spinner /> : <Play />}</span>{busy ? 'Looking in Box' : 'Look in Box now'}</button>
          <p class="soft" role="status">{said || 'Red Pen also looks by itself every 5 minutes.'}</p>
        </div>
      </div>
    </section>
    </>
  );
}
