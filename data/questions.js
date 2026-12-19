/* questions.js - the question bank.
   Teachers: to add or change a question, edit this file only. No other code needs touching.
   (It is a .js file rather than .json so the site also works when opened straight from a folder.)

   Question types:
     num          one numeric answer. form:'simplest' demands a simplified fraction; otherwise any
                  equivalent form (2/5, 0.4, 40%) is accepted. `wrong` maps specific wrong values to
                  specific feedback, so students learn WHY they were wrong.
     choice       multiple choice, with feedback on every option.
     fields       Venn diagram (layout:'venn') or two-way table (layout:'twoway').
     tree         two-stage tree diagram. prefill:[keys] pre-fills (and locks) some branches to fade scaffolding.
     selecttable  a dropdown on each row.
   level: 'guided' | 'complete' | 'independent'  (more support -> less support)
   display:true  renders a read-only worked example instead of a question. */
(function () {
  'use strict';
  var Y9 = (window.Y9 = window.Y9 || {});

  Y9.DESCRIPTORS = {
    VC2M9P01: 'Maths Y9 Probability: list outcomes of two-step experiments with and without replacement (lists, tables, tree diagrams) and assign probabilities.',
    VC2M9P02: 'Maths Y9 Probability: use relative frequencies to estimate probabilities of "and", inclusive "or" and exclusive "or" events, using Venn diagrams and two-way tables.',
    VC2M9P03: 'Maths Y9 Probability: design and run repeated chance experiments and simulations with digital tools to estimate probabilities that cannot be found exactly; compare with and without replacement.'
  };

  var B = (Y9.BANK = {});

  /* ================= 1. ONE-STEP WARM-UP ================= */
  B.m1 = {
    id: 'm1', type: 'num', level: 'guided', form: 'simplest',
    prompt: '<p>A bag holds <b>20 marbles</b>: 8 red, 7 blue and 5 green. One marble is picked at random.</p><p>What is <b>P(green)</b>? Give a simplified fraction.</p>',
    answer: 1 / 4,
    hints: ['P(event) = favourable outcomes ÷ total outcomes.', 'How many green marbles are there? How many marbles in total?', '5 out of 20. Can you divide the top and bottom by the same number?'],
    wrong: [{ v: 5 / 12, msg: 'That compares green with the <em>other colours</em> (5 to 12). The bottom number must be <b>every</b> marble in the bag.' }],
    worked: '<p>Favourable outcomes: 5 green. Total outcomes: 20.</p><p>P(green) = 5/20 = <b>1/4</b> (divide top and bottom by 5).</p>'
  };
  B.m2 = {
    id: 'm2', type: 'num', level: 'complete', form: 'simplest',
    prompt: '<p>Same bag (8 red, 7 blue, 5 green). What is <b>P(blue <em>or</em> green)</b>?</p>',
    answer: 12 / 20 * 1,
    hints: ['One pick, two colours allowed. Count all the marbles that count as a "win".', '7 blue + 5 green = ? favourable marbles.'],
    wrong: [
      { v: 35 / 400, msg: 'You multiplied. Multiplying is for "<em>and then</em>" (two picks). For "or" on a single pick, count the favourable marbles together.' },
      { v: 7 / 20, msg: 'That\'s only P(blue). Green marbles count as well.' }
    ],
    worked: '<p>Favourable: 7 + 5 = 12 marbles. P = 12/20 = <b>3/5</b>.</p>'
  };
  B.m3 = {
    id: 'm3', type: 'num', level: 'independent', form: 'simplest',
    prompt: '<p>Same bag. What is <b>P(not blue)</b>?</p>',
    answer: 13 / 20,
    hints: ['"Not blue" means every marble except the blue ones.', 'Another route: P(not blue) = 1 − P(blue).'],
    wrong: [{ v: 7 / 20, msg: 'That is P(blue), the opposite of what was asked.' }],
    worked: '<p>Not blue: 8 + 5 = 13 marbles, so 13/20. Or 1 − 7/20 = <b>13/20</b>.</p>'
  };

  /* ================= 2. VENN DIAGRAMS & TWO-WAY TABLES (VC2M9P02) ================= */
  B.v1 = {
    id: 'v1', type: 'fields', layout: 'venn', level: 'guided',
    sets: ['Basketball (A)', 'Soccer (B)'],
    prompt: '<p>A survey of <b>30</b> Year 9 students found that <b>18</b> play basketball, <b>14</b> play soccer and <b>6</b> play <em>both</em>.</p><p>Type how many students belong in <b>each region</b> of the Venn diagram.</p>',
    answers: { onlyA: 12, both: 6, onlyB: 8, neither: 4 },
    sumTo: 30,
    sumMsg: 'Check whether you have counted the overlap twice.',
    fieldHints: {
      both: '"Both" is given in the question: it goes in the overlap.',
      onlyA: 'All 18 basketball players <em>include</em> the 6 who also play soccer. How many play basketball <b>only</b>?',
      onlyB: 'The 14 soccer players include the 6 in the overlap. How many play soccer <b>only</b>?',
      neither: 'Add the three regions inside the circles, then subtract from 30.'
    },
    hints: ['Start with the overlap: the "both" number is given.', 'The 18 and the 14 both contain the 6 students who play both sports.', 'The four regions must add up to the 30 students surveyed.'],
    worked: '<p>Only A = 18 − 6 = 12. Only B = 14 − 6 = 8. Both = 6.</p><p>Inside the circles: 12 + 6 + 8 = 26. Neither = 30 − 26 = <b>4</b>.</p>'
  };
  B.v2 = {
    id: 'v2', type: 'num', level: 'complete', form: 'simplest',
    prompt: '<p>Using your diagram: what is <b>P(plays basketball <em>and</em> soccer)</b>?</p>',
    answer: 6 / 30,
    hints: ['"And" means the overlap only.'],
    worked: '<p>6 students out of 30: 6/30 = <b>1/5</b>.</p>'
  };
  B.v3 = {
    id: 'v3', type: 'num', level: 'complete', form: 'simplest',
    prompt: '<p>What is <b>P(plays basketball <em>or</em> soccer <em>or</em> both)</b>? (This is called an <em>inclusive</em> "or".)</p>',
    answer: 26 / 30,
    hints: ['Count every student who is inside either circle, each student once.', 'Add the three regions inside the circles, or compute 30 − (neither).'],
    wrong: [
      { v: 20 / 30, msg: 'That counts students who play <b>exactly one</b> sport. An inclusive "or" includes the students who play both.' },
      { v: 32 / 30, msg: 'You added 18 + 14, which counts the 6 students in the overlap twice.' }
    ],
    worked: '<p>12 + 6 + 8 = 26 students are in at least one circle. P = 26/30 = <b>13/15</b>.</p><p>Check with a formula: P(A or B) = P(A) + P(B) − P(A and B) = 18/30 + 14/30 − 6/30 = 26/30.</p>'
  };
  B.v4 = {
    id: 'v4', type: 'num', level: 'independent', form: 'simplest',
    prompt: '<p>What is <b>P(plays <em>exactly one</em> of the two sports)</b>? (This is an <em>exclusive</em> "or".)</p>',
    answer: 20 / 30,
    hints: ['Exclusive means "one or the other but NOT both".', 'Which regions of the diagram are left once you leave out the overlap?'],
    wrong: [{ v: 26 / 30, msg: 'That includes the 6 who play both. "Exactly one" leaves the overlap out.' }],
    worked: '<p>Only A + only B = 12 + 8 = 20. P = 20/30 = <b>2/3</b>.</p>'
  };

  B.t1 = {
    id: 't1', type: 'fields', layout: 'twoway', level: 'guided',
    prompt: '<p>A class of 30 students is sorted by gender and whether they wear glasses. Fill in the three missing values.</p>',
    table: {
      cols: ['Wears glasses', 'No glasses', 'Total'],
      rows: [
        { label: 'Female', cells: [5, { key: 'fn' }, 15] },
        { label: 'Male', cells: [{ key: 'mg' }, 12, 15] },
        { label: 'Total', cells: [8, { key: 'tn' }, 30] }
      ]
    },
    answers: { fn: 10, mg: 3, tn: 22 },
    fieldHints: {
      fn: 'Female row: 5 + ? = 15.',
      mg: 'Glasses column: 5 + ? = 8 (or Male row: ? + 12 = 15).',
      tn: 'No-glasses column: 10 + 12 = ? (or 30 − 8).'
    },
    hints: ['Every row adds across to its total, and every column adds down to its total.', 'Start with a row or column that has only one missing value.'],
    worked: '<p>Female no glasses: 15 − 5 = <b>10</b>. Male glasses: 8 − 5 = <b>3</b>. Total no glasses: 10 + 12 = <b>22</b> (check: 8 + 22 = 30).</p>'
  };
  B.t2 = {
    id: 't2', type: 'num', level: 'complete', form: 'simplest',
    prompt: '<p>One student is chosen at random from the class. What is <b>P(female <em>and</em> wears glasses)</b>?</p>',
    answer: 5 / 30,
    hints: ['Find the cell where "Female" and "Wears glasses" meet.'],
    worked: '<p>5 students out of 30: 5/30 = <b>1/6</b>.</p>'
  };
  B.t3 = {
    id: 't3', type: 'num', level: 'independent', form: 'simplest',
    prompt: '<p>What is <b>P(female <em>or</em> wears glasses)</b> (inclusive: could be both)?</p>',
    answer: 18 / 30,
    hints: ['Count everyone who is female, or wears glasses, or both, each person once.', 'If you add 15 + 8, who has been counted twice?'],
    wrong: [{ v: 23 / 30, msg: '15 + 8 counts the 5 girls who wear glasses <b>twice</b>. Subtract them once.' }],
    worked: '<p>15 females + 8 glasses − 5 both = 18. P = 18/30 = <b>3/5</b>.</p>'
  };

  /* ================= 3. TREE DIAGRAMS (VC2M9P01) ================= */
  B['ex-tree'] = {
    id: 'ex-tree', type: 'tree', display: true,
    prompt: '<p>A bag has <b>2 red</b> and <b>3 blue</b> marbles. Pick one, <b>put it back</b>, then pick again.</p>',
    stage1: [{ label: 'Red', answer: '2/5' }, { label: 'Blue', answer: '3/5' }],
    stage2: [[{ label: 'Red', answer: '2/5' }, { label: 'Blue', answer: '3/5' }], [{ label: 'Red', answer: '2/5' }, { label: 'Blue', answer: '3/5' }]],
    explain: '<p><b>How to read it:</b> each branch shows the probability of that pick. To find the probability of a whole path, <b>multiply along the branches</b>: P(Red, Red) = 2/5 × 2/5 = 4/25.</p><p>The four outcomes add to 1: 4/25 + 6/25 + 6/25 + 9/25 = 25/25. Because the marble is replaced, the second-pick branches are the same on every path.</p>'
  };
  B.tr2 = {
    id: 'tr2', type: 'tree', level: 'complete', prefill: ['s1-0', 's1-1'],
    prompt: '<p>A fruit bowl has <b>3 apples</b> and <b>2 bananas</b>. A student picks a fruit, <b>replaces it</b>, then picks again. The first-pick branches are filled in. Complete the rest.</p>',
    stage1: [{ label: 'Apple', answer: '3/5' }, { label: 'Banana', answer: '2/5' }],
    stage2: [[{ label: 'Apple', answer: '3/5' }, { label: 'Banana', answer: '2/5' }], [{ label: 'Apple', answer: '3/5' }, { label: 'Banana', answer: '2/5' }]],
    treeHints: {
      s2: 'The fruit is <b>replaced</b>, so the bowl is back to 3 apples and 2 bananas for the second pick.',
      out: 'Multiply the two branch probabilities along each path.'
    },
    hints: ['The fruit goes back in the bowl, so what does the bowl look like for the second pick?', 'Each outcome = first branch × second branch.'],
    worked: '<p>Second-pick branches are the same as the first: 3/5 and 2/5.</p><p>Outcomes: Apple,Apple = 9/25; Apple,Banana = 6/25; Banana,Apple = 6/25; Banana,Banana = 4/25.</p>'
  };
  B.tr2b = {
    id: 'tr2b', type: 'num', level: 'complete', form: 'simplest',
    prompt: '<p>From your tree: what is <b>P(two apples)</b> with replacement?</p>',
    answer: 9 / 25,
    hints: ['Which path in your tree is Apple then Apple?'],
    worked: '<p>3/5 × 3/5 = <b>9/25</b>.</p>'
  };
  B.tr3 = {
    id: 'tr3', type: 'tree', level: 'independent',
    prompt: '<p>Same bowl (3 apples, 2 bananas), but this time the first fruit is <b>eaten, not replaced</b>. Complete the whole tree.</p>',
    stage1: [{ label: 'Apple', answer: '3/5' }, { label: 'Banana', answer: '2/5' }],
    stage2: [[{ label: 'Apple', answer: '2/4' }, { label: 'Banana', answer: '2/4' }], [{ label: 'Apple', answer: '3/4' }, { label: 'Banana', answer: '1/4' }]],
    treeHints: {
      s1: 'The first pick is from the full bowl: 3 apples and 2 bananas.',
      s2: 'After the first fruit is <b>removed</b>, count what is left. How many fruit in total? How many of each kind?',
      out: 'Multiply along each path.'
    },
    hints: ['After an apple is eaten, the bowl has 2 apples and 2 bananas: 4 fruit.', 'After a banana is eaten, it has 3 apples and 1 banana: 4 fruit.', 'The pair of branches leaving each point must add to 1.'],
    worked: '<p>After Apple: 2 apples + 2 bananas left (4 fruit), so 2/4 and 2/4.</p><p>After Banana: 3 apples + 1 banana left, so 3/4 and 1/4.</p><p>Outcomes: AA = 3/5 × 2/4 = 6/20; AB = 3/5 × 2/4 = 6/20; BA = 2/5 × 3/4 = 6/20; BB = 2/5 × 1/4 = 2/20. They add to 20/20.</p>'
  };
  B.tr3b = {
    id: 'tr3b', type: 'num', level: 'independent', form: 'simplest',
    prompt: '<p>What is <b>P(two apples)</b> <em>without</em> replacement?</p>',
    answer: 3 / 10,
    hints: ['Read the Apple, Apple outcome from your tree.'],
    wrong: [{ v: 9 / 25, msg: 'That\'s the <em>with replacement</em> answer. Without replacement, how many apples and how many fruit are left for the second pick?' }],
    worked: '<p>3/5 × 2/4 = 6/20 = <b>3/10</b>.</p>'
  };
  B.tr4 = {
    id: 'tr4', type: 'choice', level: 'independent', correct: 'fewer',
    prompt: '<p>P(two apples) is <b>0.36</b> with replacement but only <b>0.30</b> without. Which explanation is best?</p>',
    options: [
      { id: 'fewer', text: 'Once an apple is removed, the bowl has a smaller <em>share</em> of apples (2 out of 4), so the second pick is less likely to be an apple.', feedback: 'Yes: removing an apple changes both the number of apples and the total, so the second-pick probability drops from 3/5 to 2/4.' },
      { id: 'outcomes', text: 'There are fewer outcomes without replacement.', feedback: 'The tree still has four outcomes. What changes is the <em>probabilities on the second branches</em>.' },
      { id: 'luck', text: 'It\'s just luck; the two should be equal in theory.', feedback: 'They are different in theory, not by luck. Removing a fruit changes what is left in the bowl.' }
    ],
    worked: '<p>With replacement the second pick is 3/5 (apple). Without, it is 2/4, which is smaller than 3/5.</p>'
  };
  B.tr5 = {
    id: 'tr5', type: 'num', level: 'independent', form: 'simplest',
    prompt: '<p>Without replacement, what is <b>P(exactly one apple and one banana)</b>, in either order?</p>',
    answer: 3 / 5,
    hints: ['Which two outcomes in your tree give one of each?', 'Add the probabilities of those two paths.'],
    wrong: [{ v: 3 / 10, msg: 'That is only one order (Apple then Banana). Banana then Apple counts too.' }],
    worked: '<p>AB (6/20) + BA (6/20) = 12/20 = <b>3/5</b>.</p>'
  };

  /* ================= 4. DEPENDENT EVENTS ================= */
  B.d1 = {
    id: 'd1', type: 'num', level: 'independent', form: 'simplest',
    prompt: '<p>The probability of rain on Saturday is <b>1/3</b>. <em>If</em> it rains on Saturday, the probability of rain on Sunday rises to <b>1/2</b>.</p><p>What is <b>P(rain on both days)</b>?</p>',
    answer: 1 / 6,
    hints: ['"Both days" means Saturday rain <em>and then</em> Sunday rain.', 'For "and then", multiply the probabilities along the path.'],
    wrong: [{ v: 5 / 6, msg: 'That is 1/3 + 1/2. Adding is for "or". Both days is "and then", so multiply.' }],
    worked: '<p>P(rain Sat) × P(rain Sun given rain Sat) = 1/3 × 1/2 = <b>1/6</b>.</p>'
  };

  /* ================= 5. EXPERIMENTS & SIMULATION (VC2M9P03 / P02) ================= */
  B.e1 = {
    id: 'e1', type: 'choice', level: 'independent', correct: 'few',
    prompt: '<p>A coin lands heads <b>7 times in 10 tosses</b>. What is the best conclusion?</p>',
    options: [
      { id: 'biased', text: 'The coin is biased towards heads.', feedback: '10 tosses is far too few to decide that. Fair coins often give 7 heads in 10 tosses.' },
      { id: 'few', text: '10 tosses is too few to say. Short runs vary a lot, and 1/2 is still our best model until we have much more data.', feedback: 'Yes. Relative frequencies from small samples wobble; long runs settle closer to the true probability.' },
      { id: 'tails', text: 'Tails is now more likely on the next toss.', feedback: 'Each toss is independent. The coin has no memory, so tails is still 1/2.' }
    ],
    worked: '<p>Small samples are unreliable. A big experiment, or a simulation of thousands of tosses, gives a much better estimate.</p>'
  };
  B.e2 = {
    id: 'e2', type: 'num', level: 'independent', tol: 0.006,
    prompt: '<p>Your class pooled its Win-a-Car results: switchers won <b>131 out of 200</b> games. What is the <b>relative frequency</b> of a win when switching? (fraction, decimal or %)</p>',
    answer: 131 / 200,
    hints: ['Relative frequency = number of wins ÷ number of games.'],
    worked: '<p>131 ÷ 200 = <b>0.655</b>, or 65.5%.</p>'
  };
  B.e3 = {
    id: 'e3', type: 'choice', level: 'independent', correct: 'close',
    prompt: '<p>Theory says switching wins with probability 2/3 ≈ 0.667. The class experiment gave 0.655. What is the best comment?</p>',
    options: [
      { id: 'wrong', text: 'The theory must be wrong because the numbers are not identical.', feedback: 'Experimental results vary around the theoretical probability. They are almost never exactly equal.' },
      { id: 'close', text: 'The results are close. Experimental probability varies from the theoretical value, and more trials usually bring it closer.', feedback: 'Yes. This is why we pool data and run simulations with thousands of trials.' },
      { id: 'faulty', text: 'The experiment must have been faulty.', feedback: 'A small difference is expected from chance alone, so it does not mean the experiment was faulty.' }
    ],
    worked: '<p>0.655 and 0.667 differ by about 0.012, a small gap you would expect from chance with 200 games.</p>'
  };

  /* ================= THE BASICS PAGE (learn/basics.html) =================
     Every question here is self-contained so it makes sense on the page it sits on. */
  B.b1 = {
    id: 'b1', type: 'selecttable', level: 'guided', colHead: 'Event', selHead: 'How likely is it?',
    prompt: '<p>Match each event to the best word from the probability scale.</p>',
    options: ['Impossible', 'Unlikely', 'Even chance', 'Likely', 'Certain'],
    rows: [
      { label: 'A fair coin lands on heads or tails.', answer: 'Certain', hint: 'There are no other outcomes, so P = 1.' },
      { label: 'You roll a 7 on a standard six-sided die.', answer: 'Impossible', hint: 'A standard die only goes up to 6, so P = 0.' },
      { label: 'A fair coin lands on heads.', answer: 'Even chance', hint: '1 favourable outcome out of 2 equally likely outcomes.' },
      { label: 'You roll anything except a 6 on a fair die.', answer: 'Likely', hint: '5 of the 6 outcomes work, so P = 5/6, close to 1.' },
      { label: 'You roll a 6 on a fair die.', answer: 'Unlikely', hint: '1 favourable outcome out of 6, so P = 1/6, close to 0.' }
    ],
    hints: ['Work out the probability as a fraction first, then decide whether it sits near 0, near 1/2 or near 1.'],
    worked: '<p>Certain = 1, impossible = 0, even chance = 1/2. 1/6 is near 0 (unlikely) and 5/6 is near 1 (likely).</p>'
  };
  B.b10 = {
    id: 'b10', type: 'num', level: 'independent', form: 'simplest',
    prompt: '<p>A machine holds <b>4 red, 3 blue and 3 green</b> balls. One is released at random. What is <b>P(not red)</b>?</p>',
    answer: 6 / 10,
    hints: ['"Not red" means every ball that is not red: blue and green together.', 'Or use the complement: P(not red) = 1 − P(red).'],
    wrong: [{ v: 4 / 10, msg: 'That is P(<em>red</em>), the opposite of what was asked.' }],
    worked: '<p>Not red: 3 + 3 = 6 balls out of 10, so 6/10 = <b>3/5</b>. Check: 1 − 4/10 = 6/10.</p>'
  };
  B.b2 = {
    id: 'b2', type: 'num', level: 'guided', form: 'simplest',
    prompt: '<p>Two fair dice are rolled and the numbers are <b>added</b>. What is <b>P(sum is 7)</b>?</p><p class="small muted">Tip: use the sample-space grid above. There are 36 equally likely pairs.</p>',
    answer: 6 / 36,
    hints: ['How many of the 36 cells in the grid show a 7?', 'The 7s run along a diagonal: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1).'],
    wrong: [{ v: 1 / 11, msg: 'That treats the 11 possible sums (2 to 12) as equally likely. They are not: 7 can be made in more ways than 2 can. Count <b>pairs</b> out of 36 instead.' }],
    worked: '<p>Six pairs make 7, out of 36 equally likely pairs: 6/36 = <b>1/6</b>.</p>'
  };
  B.b3 = {
    id: 'b3', type: 'num', level: 'complete', form: 'simplest',
    prompt: '<p>Two fair dice are rolled and added. What is <b>P(sum is less than 4)</b>?</p>',
    answer: 3 / 36,
    hints: ['Which sums are less than 4? Only 2 and 3.', 'Count the pairs for each: (1,1) makes 2; (1,2) and (2,1) make 3.'],
    wrong: [{ v: 3 / 11, msg: 'You counted sums, but the 11 sums are not equally likely. Count <b>pairs</b> out of 36.' }],
    worked: '<p>Sum 2: 1 pair. Sum 3: 2 pairs. Total 3 pairs out of 36: 3/36 = <b>1/12</b>.</p>'
  };
  B.b4 = {
    id: 'b4', type: 'choice', level: 'independent', correct: 'ways',
    prompt: '<p>When two dice are added there are 11 possible totals (2 to 12), but P(sum = 7) is <b>not</b> 1/11. Why?</p>',
    options: [
      { id: 'ways', text: 'Some totals can be made in more ways than others, so the totals are not equally likely.', feedback: 'Yes. 7 can be made 6 ways but 2 only one way. The 36 <em>pairs</em> are equally likely, not the 11 sums.' },
      { id: 'dice', text: 'Dice are not fair when you roll two at once.', feedback: 'Each die is still fair. The issue is what we count: pairs are equally likely, sums are not.' },
      { id: 'rule', text: 'The rule P = favourable ÷ total does not work for two dice.', feedback: 'The rule works fine, as long as you count <em>equally likely</em> outcomes. Use the 36 pairs.' }
    ],
    worked: '<p>The rule needs equally likely outcomes. The 36 pairs are equally likely; the 11 totals are not.</p>'
  };
  B.b5 = {
    id: 'b5', type: 'num', level: 'guided', unit: 'sixes', prob: false,
    prompt: '<p>A fair die is rolled <b>120 times</b>. About how many sixes would you <b>expect</b>?</p>',
    answer: 20, placeholder: 'a number',
    hints: ['Expected number = probability × number of trials.', 'P(6) = 1/6. What is 1/6 of 120?'],
    wrong: [{ v: 6, msg: 'That is 120 ÷ 20. Multiply the probability 1/6 by 120 (or divide 120 by 6).' }],
    worked: '<p>1/6 × 120 = <b>20</b>. In practice you will usually get a number close to 20, but not exactly 20.</p>'
  };
  B.b6 = {
    id: 'b6', type: 'num', level: 'complete', form: 'simplest',
    prompt: '<p>A spinner landed on blue <b>18 times in 60 spins</b>. What is the <b>relative frequency</b> of blue? Give a simplified fraction.</p>',
    answer: 18 / 60,
    hints: ['Relative frequency = times it happened ÷ number of trials.'],
    worked: '<p>18/60 = <b>3/10</b> (= 0.3 = 30%). This is an <em>estimate</em> of the true probability of blue.</p>'
  };
  B.b9 = {
    id: 'b9', type: 'num', level: 'independent', form: 'simplest',
    prompt: '<p>A bag has <b>4 red and 1 blue</b> marble. Two marbles are drawn <b>without replacement</b>. What is <b>P(both red)</b>?</p>',
    answer: 12 / 20,
    hints: ['First pick: how many red out of how many marbles?', 'After one red is removed, how many red and how many marbles are left?', 'Multiply the two branch probabilities.'],
    wrong: [{ v: 16 / 25, msg: 'That is the <em>with replacement</em> answer (4/5 × 4/5). Without replacement the second pick is from 4 marbles, not 5.' }],
    worked: '<p>P(first red) = 4/5. Then 3 red remain out of 4 marbles: 3/4. P(both red) = 4/5 × 3/4 = 12/20 = <b>3/5</b>.</p>'
  };
  B.b7 = {
    id: 'b7', type: 'num', level: 'independent', form: 'simplest',
    prompt: '<p>In a class of <b>25</b> students, 10 have a dog, 8 have a cat and <b>3 have both</b>. One student is chosen at random. What is <b>P(has a dog or a cat or both)</b>?</p>',
    answer: 15 / 25,
    hints: ['Draw a Venn diagram. The 10 dog owners include the 3 who have both.', 'Dog only = 7, cat only = 5, both = 3. Add the three regions inside the circles.'],
    wrong: [{ v: 18 / 25, msg: 'You added 10 + 8, which counts the 3 students with both pets <b>twice</b>. Subtract them once: 10 + 8 − 3.' }],
    worked: '<p>7 + 3 + 5 = 15 students have at least one pet. P = 15/25 = <b>3/5</b>. Formula: 10/25 + 8/25 − 3/25 = 15/25.</p>'
  };
  B.b8 = {
    id: 'b8', type: 'choice', level: 'independent', correct: 'evenodd',
    prompt: '<p>Two events are <b>mutually exclusive</b> if they cannot both happen on the same roll. A fair die is rolled. Which pair of events is mutually exclusive?</p>',
    options: [
      { id: 'evenodd', text: 'Rolling an even number, and rolling an odd number.', feedback: 'Yes. No number is both even and odd, so the events cannot overlap.' },
      { id: 'evengt3', text: 'Rolling an even number, and rolling more than 3.', feedback: 'Both happen if you roll a 4 or a 6, so they overlap.' },
      { id: 'primeodd', text: 'Rolling a prime number, and rolling an odd number.', feedback: 'Both happen if you roll a 3 or a 5, so they overlap.' }
    ],
    worked: '<p>Mutually exclusive means <b>no shared outcomes</b>. In a Venn diagram, the circles would not overlap, so P(A and B) = 0.</p>'
  };

  /* ================= MONTY HALL ROUND (Round 1: Win a Car) ================= */
  B.mh1 = {
    id: 'mh1', type: 'num', level: 'guided', form: 'simplest',
    prompt: '<p>There are 3 doors: one car, two goats. You pick Door 1 before the host does anything.</p><p><b>P(the car is behind your door)?</b></p>',
    answer: 1 / 3,
    hints: ['Three doors, each equally likely to hide the car.'],
    wrong: [{ v: 1 / 2, msg: 'There are <b>three</b> doors at this point, not two. The host hasn\'t opened anything yet.' }],
    worked: '<p>1 car among 3 equally likely doors: <b>1/3</b>.</p>'
  };
  B.mh2 = {
    id: 'mh2', type: 'num', level: 'guided', form: 'simplest',
    prompt: '<p>Still before the host acts: <b>P(the car is behind one of the OTHER two doors)?</b></p>',
    answer: 2 / 3,
    hints: ['The car must be behind your door or one of the others. Those probabilities add to 1.'],
    worked: '<p>1 − 1/3 = <b>2/3</b>. Together the other two doors hold 2/3 of the probability.</p>'
  };
  B.mh3 = {
    id: 'mh3', type: 'choice', level: 'complete', correct: 'move',
    prompt: '<p>The host (who <em>knows</em> where the car is) now opens a goat door among the other two. What happens to the <b>2/3</b> probability that sat on the other two doors?</p>',
    options: [
      { id: 'split', text: 'It is shared equally: your door and the other door are now 1/2 each.', feedback: 'This is the famous trap. Your first pick had a 1/3 chance, and the host <em>always</em> has a goat door to open whatever you picked, so his move tells you nothing new about your door. It stays 1/3.' },
      { id: 'move', text: 'It all moves onto the one other closed door.', feedback: 'Yes. The host never opens the car, so the 2/3 that belonged to "the other two doors" now sits on the single door he left closed.' },
      { id: 'gone', text: 'It disappears. The opened goat door is out of the game.', feedback: 'Probability is never lost. The total must still be 1. The opened door has 0, so where did its share go?' }
    ],
    worked: '<p>Your door: 1/3 (unchanged). Opened goat door: 0. The remaining door must hold 1 − 1/3 = <b>2/3</b>.</p>'
  };
  B.mh4 = {
    id: 'mh4', type: 'selecttable', level: 'complete', colHead: 'Where the car really is', selHead: 'Which strategy wins?',
    prompt: '<p>List the whole sample space. You always pick <b>Door 1</b>, and the three car positions are equally likely. In each case, which strategy wins?</p>',
    options: ['Keep wins', 'Switch wins'],
    rows: [
      { label: 'Car behind <b>Door 1</b> (your pick). Host opens Door 2 or 3.', answer: 'Keep wins', hint: 'If your first pick already hides the car, keeping wins and switching loses.' },
      { label: 'Car behind <b>Door 2</b>. Host must open Door 3.', answer: 'Switch wins', hint: 'The host is forced to open the only other goat door, leaving the car as the door you can switch to.' },
      { label: 'Car behind <b>Door 3</b>. Host must open Door 2.', answer: 'Switch wins', hint: 'The host is forced to open Door 2, so switching takes you to the car.' }
    ],
    hints: ['Ask in each case: which door does the host have to leave closed?'],
    worked: '<p>Keep wins in 1 of 3 cases; Switch wins in <b>2 of 3</b>. This table is the whole theoretical answer.</p>',
    explain: 'Keep wins in 1 of the 3 equally likely cases, switch wins in 2 of 3.'
  };
  B.mh6 = {
    id: 'mh6', type: 'num', level: 'independent', assumePercent: true, unit: '%',
    prompt: '<p><b>Use the simulator</b> (Step 4): 3 doors, host knows, <b>1000 trials</b>. Roughly what percentage of games did a switcher win?</p>',
    answer: { min: 0.6, max: 0.73 },
    placeholder: 'e.g. 66',
    hints: ['Run it again. Does your answer change? Is it always near the same value?'],
    wrong: [{ test: function (v) { return v >= 0.28 && v <= 0.38; }, msg: 'That looks like the <b>keep</b> percentage. Read the Switch row of the results.' }],
    worked: '<p>Switching wins about 2/3 ≈ 66.7% of the time. Your result will wobble slightly each run, within a few percentage points.</p>'
  };
  B.mh7 = {
    id: 'mh7', type: 'choice', level: 'independent', correct: 'half',
    prompt: '<p>In the simulator, change the host to <b>"opens a random door (might reveal the car)"</b> and run 1000 trials. Looking only at games where he <em>happened</em> to reveal a goat, how often does switching win?</p>',
    options: [
      { id: 'third', text: 'About 1/3 of the time.', feedback: 'That is the chance for keeping in the <em>knowing</em> host game. Run the simulator in random-host mode and read the Switch row.' },
      { id: 'half', text: 'About 1/2 of the time. Keep and switch are now equal.', feedback: 'Yes. With a random host, his choice carries no information: when he happens to show a goat, the car is equally likely to be behind either closed door.' },
      { id: 'twothirds', text: 'About 2/3 of the time, same as before.', feedback: 'Check the simulator. The 2/3 advantage depended on the host <em>knowing</em> and deliberately avoiding the car.' }
    ],
    worked: '<p>The knowing host\'s choice is what shifts probability onto the other door. A random host removes that information, giving 1/2 each.</p>'
  };
  B.mh8 = {
    id: 'mh8', type: 'num', level: 'independent', form: 'any',
    prompt: '<p><b>100 doors.</b> You pick one. The host, who knows where the car is, opens <b>98</b> goat doors, leaving your door and one other. What is <b>P(win by switching)</b>?</p>',
    answer: 99 / 100,
    hints: ['What is the probability your first pick had the car? Then how much probability sits on the other 99 doors?', 'All of that other probability ends up on the one door the host left closed.'],
    wrong: [{ v: 1 / 2, msg: '"Two doors left, so 50/50" is the trap again. Your door had only a 1/100 chance when you picked it, and the host\'s move doesn\'t change that.' }],
    worked: '<p>P(your pick is the car) = 1/100. So P(car is among the other 99) = 99/100, and the host\'s 98 reveals push all of it onto the single remaining door: <b>99/100</b>.</p>'
  };

  /* ================= PRACTICE QUIZ LAYOUT ================= */
  /* ================= ROUND 2: YAHTZEE (one re-roll, fixed points) ================= */
  B.yp = {
    id: 'yp', type: 'choice', level: 'complete', correct: 'b',
    prompt: '<p>In this round you get <b>one re-roll</b>. Large straight (five numbers in a row) is worth <b>40 points</b>.</p>' +
      '<p><b>Hand A: [1, 2, 3, 5, 6]</b>. Keep 1, 2, 3, 5 and re-roll the 6. You need a <b>4</b>.<br><b>Hand B: [2, 3, 4, 5, 5]</b>. Keep 2, 3, 4, 5 and re-roll one 5. You need a <b>1</b> or a <b>6</b>.</p>' +
      '<p>Which hand gives the better chance of a large straight? Make a prediction first.</p>',
    options: [
      { id: 'a', text: 'Hand A', feedback: 'Not quite. Count the numbers on the re-rolled die that would finish the straight, for each hand.' },
      { id: 'b', text: 'Hand B', feedback: 'Yes. Hand B has <b>two</b> numbers that work (1 or 6), so it is open at both ends. Hand A has only one (4). You will calculate exactly how much better in the next questions.' },
      { id: 'same', text: 'They are the same', feedback: 'Look again at how many numbers finish each straight. Hand A needs a 4. What does Hand B need?' }
    ],
    worked: '<p>Hand A: one winning number (4). Hand B: two winning numbers (1, 6). More winning numbers out of the same 6 means a higher probability.</p>'
  };
  B.y1 = {
    id: 'y1', type: 'num', level: 'guided', form: 'simplest',
    prompt: '<p><b>Hand A: [1, 2, 3, 5, 6]</b>, re-rolling the 6 and keeping the rest. The sample space is the six faces of one die: 1, 2, 3, 4, 5, 6.</p><p><b>P(large straight)?</b></p>',
    answer: 1 / 6,
    hints: ['Which faces complete the straight? Only count the ones that work.', 'Favourable outcomes ÷ total outcomes. How many favourable? How many in total?'],
    wrong: [{ v: 1 / 3, msg: 'That would be two winning faces out of 6. Hand A needs <b>only a 4</b>. (That is Hand B\'s answer.)' }],
    worked: '<p>Only a <b>4</b> completes 1-2-3-4-5. That is 1 favourable outcome out of 6, so <b>1/6</b>.</p>'
  };
  B.y2 = {
    id: 'y2', type: 'num', level: 'guided',
    prompt: '<p>A large straight scores <b>40 points</b>. For Hand A, P(large straight) = 1/6.</p><p><b>Expected value</b> = probability × points. What is the expected value of this strategy, in points? (Round to 2 decimal places.)</p>',
    answer: { min: 6.66, max: 6.67 }, unit: 'points', placeholder: 'e.g. 6.67',
    hints: ['Expected value = probability × points.', '1/6 of 40 is 40 ÷ 6.'],
    wrong: [
      { v: 40, msg: 'That is the prize if you succeed. Expected value is the prize <b>multiplied by the chance</b> of getting it, so it must be smaller.' },
      { v: 1 / 6, msg: 'That is the probability. Multiply it by the 40 points.' }
    ],
    worked: '<p>EV = 1/6 × 40 = 40 ÷ 6 ≈ <b>6.67 points</b>. Think of it as: 1/6 of the time you score 40, and 5/6 of the time you score 0.</p>'
  };
  B.y3 = {
    id: 'y3', type: 'num', level: 'complete', form: 'simplest',
    prompt: '<p><b>Hand B: [2, 3, 4, 5, 5]</b>. Keep 2, 3, 4, 5 and re-roll one 5. Both 1-2-3-4-5 and 2-3-4-5-6 count.</p><p><b>P(large straight)?</b> Give a simplified fraction.</p>',
    answer: 1 / 3,
    hints: ['List the faces that finish a straight: which ones?', '2 favourable faces out of 6. Simplify.'],
    wrong: [{ v: 1 / 6, msg: 'That counts only one winning face. A <b>1</b> works, and so does a <b>6</b>.' }],
    worked: '<p>A 1 gives 1-2-3-4-5 and a 6 gives 2-3-4-5-6. That is 2 favourable out of 6 = 2/6 = <b>1/3</b>.</p>'
  };
  B.y4 = {
    id: 'y4', type: 'num', level: 'complete',
    prompt: '<p>For Hand B, P(large straight) = 1/3 and a large straight is worth 40 points. What is the <b>expected value</b>? (2 decimal places)</p>',
    answer: { min: 13.33, max: 13.34 }, unit: 'points', placeholder: 'e.g. 13.33',
    hints: ['Probability × points.'],
    wrong: [{ v: 6.67, msg: 'That is Hand A\'s expected value (with probability 1/6). Hand B\'s probability is twice as big.' }],
    worked: '<p>EV = 1/3 × 40 = 40 ÷ 3 ≈ <b>13.33 points</b>, double Hand A.</p>'
  };
  B.y5 = {
    id: 'y5', type: 'choice', level: 'complete', correct: 'avg',
    prompt: '<p>Hand A has an expected value of about 6.67 points. Which statement is correct?</p>',
    options: [
      { id: 'one', text: 'On my turn I will score about 6.67 points.', feedback: 'You can only score 0 or 40 on that turn. 6.67 is impossible on a single re-roll. Expected value does not predict one turn.' },
      { id: 'avg', text: 'If I played this turn many, many times, my average score per turn would settle near 6.67 points.', feedback: 'Yes. Expected value is the <b>long-run average</b>. Try it in the simulator in Step 5 and watch the average settle.' },
      { id: 'min', text: 'I am guaranteed at least 6.67 points.', feedback: 'There are no guarantees: 5 times out of 6 you score nothing.' }
    ],
    worked: '<p>Single turn: 0 or 40. Average over lots of turns: 1/6 × 40 + 5/6 × 0 ≈ 6.67.</p>'
  };
  B.y6 = {
    id: 'y6', type: 'num', level: 'complete', form: 'simplest',
    prompt: '<p><b>Hand C: [4, 4, 4, 2, 6]</b>. Keep the three 4s and re-roll the other <b>two</b> dice. There are 6 × 6 = <b>36</b> equally likely outcomes. (The Explore step has a 6 × 6 grid for this.)</p><p>Aiming for <b>Yahtzee</b> (all five dice the same). What is P(Yahtzee)? Give a simplified fraction.</p>',
    answer: 1 / 36,
    hints: ['Both re-rolled dice must show a 4. How many outcomes in the grid is that?'],
    wrong: [{ v: 1 / 6, msg: 'That is the chance for <b>one</b> die to be a 4. You need <b>both</b> dice to be 4s, so the chances multiply: 1/6 × 1/6.' }],
    worked: '<p>Only (4, 4) works: 1 outcome out of 36 = <b>1/36</b>.</p>'
  };
  B.y7 = {
    id: 'y7', type: 'num', level: 'independent', form: 'simplest',
    prompt: '<p>Same hand, <b>Hand C: [4, 4, 4, 2, 6]</b>, keeping the three 4s and re-rolling two dice.</p><p>Aiming for <b>4 of a kind</b> (at least one more 4). What is P(4 of a kind)? Give a simplified fraction.</p>',
    answer: 11 / 36,
    hints: ['At least one of the two dice is a 4. Count the favourable cells in the 6 × 6 grid.', 'Counting "not a 4" is easier. How many outcomes have no 4 on either die?', '5 × 5 = 25 outcomes have no 4, so 36 − 25 = ? have at least one.'],
    wrong: [
      { v: 1 / 3, msg: 'You added 1/6 + 1/6. But the outcome (4, 4) is counted <b>twice</b> that way. Count cells in the grid instead: 6 in the first row + 6 in the first column − 1 shared cell.' },
      { v: 10 / 36, msg: 'You are one short. Don\'t forget the outcome where <b>both</b> dice are 4s. It also gives 4 of a kind (and even a Yahtzee).' }
    ],
    worked: '<p>No 4 on either die: 5 × 5 = 25 outcomes. At least one 4: 36 − 25 = 11. P = <b>11/36</b> ≈ 30.6%.</p>'
  };
  B.y8 = {
    id: 'y8', type: 'num', level: 'independent',
    prompt: '<p>4 of a kind is worth <b>30 points</b> and P(4 of a kind) = 11/36 for Hand C. The Yahtzee strategy has P = 1/36 and is worth 50 points, so its expected value is 50 × 1/36 ≈ 1.39.</p><p>What is the expected value of the <b>4 of a kind</b> strategy? (2 decimal places)</p>',
    answer: { min: 9.16, max: 9.17 }, unit: 'points', placeholder: 'e.g. 9.17',
    hints: ['Probability × points = 11/36 × 30.'],
    worked: '<p>EV = 11/36 × 30 = 330 ÷ 36 ≈ <b>9.17 points</b>.</p>'
  };
  B.y9 = {
    id: 'y9', type: 'choice', level: 'independent', correct: 'both',
    prompt: '<p>For Hand C, 4 of a kind has P ≈ 30.6% and EV ≈ 9.17. Yahtzee has P ≈ 2.8% and EV ≈ 1.39. Which statement would earn the best mark in a report?</p>',
    options: [
      { id: 'big', text: 'Yahtzee, because 50 points is the biggest prize.', feedback: 'A big prize is not enough. Yahtzee is very unlikely (about 3%), so on average it earns far less (1.39).' },
      { id: 'both', text: '4 of a kind, because it is more likely (about 31% compared with 3%) and has a higher expected value (9.17 compared with 1.39).', feedback: 'Yes. This statement uses <b>both</b> the probability and the expected value, with numbers, and compares the two strategies.' },
      { id: 'vague', text: '4 of a kind is best because it is easier.', feedback: 'True, but vague. Use numbers: the probability <em>and</em> the expected value of each strategy.' }
    ],
    worked: '<p>Strong statements compare both strategies and give <b>both</b> measures, with numbers.</p>'
  };
  B.y10 = {
    id: 'y10', type: 'choice', level: 'independent', correct: 'trade',
    prompt: '<p>Two strategies for the same hand:</p>' +
      '<ul><li><b>Strategy X:</b> worth 20 points, probability 2/5. EV = 8.</li><li><b>Strategy Y:</b> worth 50 points, probability 1/5. EV = 10.</li></ul>' +
      '<p>Which statement is the most complete?</p>',
    options: [
      { id: 'x', text: 'X is better because it is more likely.', feedback: 'It is more likely, but the question is about which is worth more <em>on average</em>. Look at the expected values.' },
      { id: 'trade', text: 'Y has the higher expected value (10 compared with 8), so it is better in the long run, but X is more likely to score (40% compared with 20%), so it is the safer choice for one turn.', feedback: 'Yes. When probability and expected value disagree, say so. The EV rule favours Y; X is the lower-risk option.' },
      { id: 'y', text: 'Y is better because 50 points is more than 20 points.', feedback: 'Y does have the higher expected value, but you have left out the probability. Mention that Y is also less likely to succeed.' }
    ],
    worked: '<p>EV: X = 2/5 × 20 = 8; Y = 1/5 × 50 = 10. Probability: X = 40%, Y = 20%. Report <b>both</b>.</p>'
  };


  Y9.QUIZ = [
    { id: 'one-step', title: 'Warm-up: one-step probability', tag: 'Prior learning (Years 7–8)', codes: [],
      intro: 'Quick retrieval of the basics before we go to two steps.',
      items: [
        { example: true, title: 'Worked example', html: '<p>A bag has 20 marbles: 8 red, 7 blue, 5 green. <b>P(red)</b> = favourable ÷ total = 8/20 = <b>2/5</b>.</p>' },
        'm1', 'm2', 'm3'
      ] },
    { id: 'venn-two-way', title: 'Venn diagrams and two-way tables', codes: ['VC2M9P02'],
      intro: 'Organise data so that "and" and "or" questions become counting jobs.',
      items: [
        { example: true, title: 'Key idea', html: '<p><b>and</b> = in both. <b>inclusive or</b> = in either, or both. <b>exclusive or</b> = in one or the other, <em>not</em> both. P(A or B) = P(A) + P(B) − P(A and B).</p>' },
        'v1', 'v2', 'v3', 'v4', 't1', 't2', 't3'
      ] },
    { id: 'trees', title: 'Tree diagrams: with and without replacement', codes: ['VC2M9P01'],
      intro: 'Map every outcome of a two-step experiment, then multiply along the branches.',
      items: ['ex-tree', 'tr2', 'tr2b', 'tr3', 'tr3b', 'tr4', 'tr5'] },
    { id: 'dependent', title: 'Dependent events', codes: ['VC2M9P01'],
      intro: 'When step 1 changes the probabilities in step 2.',
      items: ['d1'] },
    { id: 'experiments', title: 'Experiments and simulations', codes: ['VC2M9P03', 'VC2M9P02'],
      intro: 'Experimental results versus theoretical probability.',
      items: ['e1', 'e2', 'e3'] }
  ];
})();
