'use client';

import {useRef, useState} from 'react';

const steps = [
  {
    title: 'Prepare for the call',
    instruction: 'Choose Plumbing and use “Describe it without a photo.” Write where the leak is and when you see it.',
    label: 'Sample description',
    sample: 'Water collects under my kitchen sink when I run the faucet. I first noticed it yesterday.',
    action: 'Preview contractor message',
    resultTitle: 'Message for your plumber',
    result: 'Hi, water collects under my kitchen sink when I run the faucet. I first noticed it yesterday. Could you take a look and send me a written quote? Please let me know what photos or details you need before the visit.',
    takeaway: 'On your own repair, you can edit the message and save the repair with your call notes.',
  },
  {
    title: 'Understand your quote',
    instruction: 'Pick “Understand a quote I received.” You can review one quote or compare two. Look for what the price covers and what still needs an answer.',
    label: 'Sample quote excerpt',
    sample: 'Replace the drain trap under the kitchen sink. Includes labor and parts. Total: $225.',
    action: 'Review sample quote',
    resultTitle: 'What to ask the plumber',
    result: 'The $225 includes parts and labor for the drain trap. Ask whether the price includes testing for leaks after installation and whether the repair comes with a warranty.',
    takeaway: 'In the quote tool, you can pick a built-in sample quote or add your own.',
  },
  {
    title: 'Track a repair and warranty',
    instruction: 'Once the work is done, open Repairs, Warranties & Permits and choose “Add a record.” Enter what was fixed and any warranty details.',
    label: 'Sample repair details',
    sample: 'Kitchen sink drain trap replaced · Contractor work · 90-day labor warranty.',
    action: 'Save sample record',
    resultTitle: 'Sample record saved in this demo',
    result: 'Kitchen sink drain trap · Contractor work · Warranty covers labor for 90 days.',
    takeaway: 'For a real repair, you can also record who did the work and the date the warranty ends.',
  },
];

export default function RepairDemo() {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [stage, setStage] = useState(0);
  const [revealed, setRevealed] = useState([false, false, false]);
  const step = steps[stage];

  function goTo(next: number) {
    setStage(next);
    heading.current?.focus();
    dialog.current?.scrollTo(0, 0);
  }

  function open() {
    setStage(0);
    setRevealed([false, false, false]);
    dialog.current?.showModal();
    heading.current?.focus();
  }

  return (
    <div className="repair-demo-entry">
      <div>
        <h3>How to use Contractor Hub</h3>
        <p>Follow a sample kitchen sink repair from the first call to the final record.</p>
      </div>
      <button className="button" type="button" onClick={open}>Try a demo</button>
      <dialog ref={dialog} className="repair-demo-dialog" aria-labelledby="repair-demo-title">
        <div className="repair-demo-top">
          <h2 id="repair-demo-title" ref={heading} tabIndex={-1}>Contractor Hub demo</h2>
          <button type="button" className="repair-demo-close" onClick={() => dialog.current?.close()}>Close demo</button>
        </div>
        <p className="repair-demo-note">Practice with sample information. Your real repair records are separate.</p>
        {step ? (
          <section aria-labelledby="repair-demo-step">
            <p className="repair-demo-progress">Step {stage + 1} of {steps.length}</p>
            <h3 id="repair-demo-step" aria-live="polite">{step.title}</h3>
            <p>{step.instruction}</p>
            <div className="repair-demo-sample">
              <strong>{step.label}</strong>
              <p>{step.sample}</p>
            </div>
            {revealed[stage] ? (
              <div className="repair-demo-result" role="status">
                <strong>{step.resultTitle}</strong>
                <p>{step.result}</p>
                <p>{step.takeaway}</p>
              </div>
            ) : (
              <button type="button" className="button" onClick={() => setRevealed(previous => previous.map((shown, index) => shown || index === stage))}>
                {step.action}
              </button>
            )}
          </section>
        ) : (
          <section aria-labelledby="repair-demo-step">
            <h3 id="repair-demo-step" aria-live="polite">You finished the demo</h3>
            <p>Choose the tool that fits where you are in your repair.</p>
            <div className="actions">
              <a className="button" href="/#prepare" onClick={() => dialog.current?.close()}>Prepare for a call</a>
              <a className="button secondary" href="/legacy/#quote">Open quote review</a>
              <a className="button secondary" href="/legacy/#manual">Open Repairs, Warranties & Permits</a>
            </div>
          </section>
        )}
        <div className="repair-demo-controls actions">
          {stage > 0 && <button type="button" className="secondary" onClick={() => goTo(stage - 1)}>Back</button>}
          {step && <button type="button" onClick={() => goTo(stage + 1)}>{stage === steps.length - 1 ? 'Finish demo' : 'Next step'}</button>}
        </div>
      </dialog>
    </div>
  );
}
