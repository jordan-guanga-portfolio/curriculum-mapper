import type { FrameworkNode, FrameworkSpec } from '../types'

/**
 * AP Course and Exam Description frameworks.
 *
 * Unlike CCSS, NGSS and C3, these are NOT open data. College Board publishes
 * each CED as a PDF and there is no machine-readable release, so this module is
 * transcribed by hand from the official "Course at a Glance" pages
 * (apcentral.collegeboard.org/media/pdf/ap-<course>-course-at-a-glance.pdf).
 *
 * Only the STRUCTURE is stored — unit numbers and titles, topic numbers and
 * titles, and big-idea codes. Learning objectives and essential knowledge
 * statements are deliberately not reproduced: they are the substantive
 * copyrighted content, and alignment only needs the codes.
 *
 * Each course exposes two root groups, because CSIS documents cite both forms:
 *   Units      → unit → topic     (e.g. AP-CALC.U1 → AP-CALC.1.1)
 *   Big ideas  → big idea          (e.g. AP-CALC.CHA)
 * A topic's big idea is recorded on the topic node's `bigIdea` tag in
 * AP_TOPIC_BIG_IDEA below rather than by re-parenting, since a tree gives each
 * node one parent and the unit ordering is the one teachers plan against.
 */

interface Unit {
  n: number
  title: string
  topics: [string, string, string?][] // [topic number, title, big idea code]
}

interface Ced {
  slug: string
  name: string
  subject: FrameworkSpec['subject']
  prefix: string
  bigIdeas: [string, string][]
  bigIdeaLabel: string
  units: Unit[]
  note: string
}

// ---------------------------------------------------------------- AP Calculus

const CALCULUS: Ced = {
  slug: 'ap-calculus',
  name: 'AP Calculus AB/BC (CED)',
  subject: 'Math',
  prefix: 'AP-CALC',
  bigIdeaLabel: 'Big Ideas',
  bigIdeas: [
    ['CHA', 'Change'],
    ['LIM', 'Limits'],
    ['FUN', 'Analysis of Functions'],
  ],
  note: 'Units 9 and 10 are BC only; individual BC-only topics are marked in their titles.',
  units: [
    {
      n: 1,
      title: 'Limits and Continuity',
      topics: [
        ['1.1', 'Introducing Calculus: Can Change Occur at an Instant?', 'CHA'],
        ['1.2', 'Defining Limits and Using Limit Notation', 'LIM'],
        ['1.3', 'Estimating Limit Values from Graphs', 'LIM'],
        ['1.4', 'Estimating Limit Values from Tables', 'LIM'],
        ['1.5', 'Determining Limits Using Algebraic Properties of Limits', 'LIM'],
        ['1.6', 'Determining Limits Using Algebraic Manipulation', 'LIM'],
        ['1.7', 'Selecting Procedures for Determining Limits', 'LIM'],
        ['1.8', 'Determining Limits Using the Squeeze Theorem', 'LIM'],
        ['1.9', 'Connecting Multiple Representations of Limits', 'LIM'],
        ['1.10', 'Exploring Types of Discontinuities', 'LIM'],
        ['1.11', 'Defining Continuity at a Point', 'LIM'],
        ['1.12', 'Confirming Continuity over an Interval', 'LIM'],
        ['1.13', 'Removing Discontinuities', 'LIM'],
        ['1.14', 'Connecting Infinite Limits and Vertical Asymptotes', 'LIM'],
        ['1.15', 'Connecting Limits at Infinity and Horizontal Asymptotes', 'LIM'],
        ['1.16', 'Working with the Intermediate Value Theorem (IVT)', 'FUN'],
      ],
    },
    {
      n: 2,
      title: 'Differentiation: Definition and Basic Derivative Rules',
      topics: [
        ['2.1', 'Defining Average and Instantaneous Rates of Change at a Point', 'CHA'],
        ['2.2', 'Defining the Derivative of a Function and Using Derivative Notation', 'CHA'],
        ['2.3', 'Estimating Derivatives of a Function at a Point', 'CHA'],
        ['2.4', 'Connecting Differentiability and Continuity: Determining When Derivatives Do and Do Not Exist', 'FUN'],
        ['2.5', 'Applying the Power Rule', 'FUN'],
        ['2.6', 'Derivative Rules: Constant, Sum, Difference, and Constant Multiple', 'FUN'],
        ['2.7', 'Derivatives of cos x, sin x, e^x, and ln x', 'FUN'],
        ['2.8', 'The Product Rule', 'FUN'],
        ['2.9', 'The Quotient Rule', 'FUN'],
        ['2.10', 'Finding the Derivatives of Tangent, Cotangent, Secant, and/or Cosecant Functions', 'FUN'],
      ],
    },
    {
      n: 3,
      title: 'Differentiation: Composite, Implicit, and Inverse Functions',
      topics: [
        ['3.1', 'The Chain Rule', 'FUN'],
        ['3.2', 'Implicit Differentiation', 'FUN'],
        ['3.3', 'Differentiating Inverse Functions', 'FUN'],
        ['3.4', 'Differentiating Inverse Trigonometric Functions', 'FUN'],
        ['3.5', 'Selecting Procedures for Calculating Derivatives', 'FUN'],
        ['3.6', 'Calculating Higher-Order Derivatives', 'FUN'],
      ],
    },
    {
      n: 4,
      title: 'Contextual Applications of Differentiation',
      topics: [
        ['4.1', 'Interpreting the Meaning of the Derivative in Context', 'CHA'],
        ['4.2', 'Straight-Line Motion: Connecting Position, Velocity, and Acceleration', 'CHA'],
        ['4.3', 'Rates of Change in Applied Contexts Other Than Motion', 'CHA'],
        ['4.4', 'Introduction to Related Rates', 'CHA'],
        ['4.5', 'Solving Related Rates Problems', 'CHA'],
        ['4.6', 'Approximating Values of a Function Using Local Linearity and Linearization', 'CHA'],
        ['4.7', "Using L'Hospital's Rule for Determining Limits of Indeterminate Forms", 'LIM'],
      ],
    },
    {
      n: 5,
      title: 'Analytical Applications of Differentiation',
      topics: [
        ['5.1', 'Using the Mean Value Theorem', 'FUN'],
        ['5.2', 'Extreme Value Theorem, Global Versus Local Extrema, and Critical Points', 'FUN'],
        ['5.3', 'Determining Intervals on Which a Function Is Increasing or Decreasing', 'FUN'],
        ['5.4', 'Using the First Derivative Test to Determine Relative (Local) Extrema', 'FUN'],
        ['5.5', 'Using the Candidates Test to Determine Absolute (Global) Extrema', 'FUN'],
        ['5.6', 'Determining Concavity of Functions over Their Domains', 'FUN'],
        ['5.7', 'Using the Second Derivative Test to Determine Extrema', 'FUN'],
        ['5.8', 'Sketching Graphs of Functions and Their Derivatives', 'FUN'],
        ['5.9', 'Connecting a Function, Its First Derivative, and Its Second Derivative', 'FUN'],
        ['5.10', 'Introduction to Optimization Problems', 'FUN'],
        ['5.11', 'Solving Optimization Problems', 'FUN'],
        ['5.12', 'Exploring Behaviors of Implicit Relations', 'FUN'],
      ],
    },
    {
      n: 6,
      title: 'Integration and Accumulation of Change',
      topics: [
        ['6.1', 'Exploring Accumulations of Change', 'CHA'],
        ['6.2', 'Approximating Areas with Riemann Sums', 'LIM'],
        ['6.3', 'Riemann Sums, Summation Notation, and Definite Integral Notation', 'LIM'],
        ['6.4', 'The Fundamental Theorem of Calculus and Accumulation Functions', 'FUN'],
        ['6.5', 'Interpreting the Behavior of Accumulation Functions Involving Area', 'FUN'],
        ['6.6', 'Applying Properties of Definite Integrals', 'FUN'],
        ['6.7', 'The Fundamental Theorem of Calculus and Definite Integrals', 'FUN'],
        ['6.8', 'Finding Antiderivatives and Indefinite Integrals: Basic Rules and Notation', 'FUN'],
        ['6.9', 'Integrating Using Substitution', 'FUN'],
        ['6.10', 'Integrating Functions Using Long Division and Completing the Square', 'FUN'],
        ['6.11', 'Integrating Using Integration by Parts (BC only)', 'FUN'],
        ['6.12', 'Using Linear Partial Fractions (BC only)', 'FUN'],
        ['6.13', 'Evaluating Improper Integrals (BC only)', 'LIM'],
        ['6.14', 'Selecting Techniques for Antidifferentiation', 'FUN'],
      ],
    },
    {
      n: 7,
      title: 'Differential Equations',
      topics: [
        ['7.1', 'Modeling Situations with Differential Equations', 'FUN'],
        ['7.2', 'Verifying Solutions for Differential Equations', 'FUN'],
        ['7.3', 'Sketching Slope Fields', 'FUN'],
        ['7.4', 'Reasoning Using Slope Fields', 'FUN'],
        ['7.5', "Approximating Solutions Using Euler's Method (BC only)", 'FUN'],
        ['7.6', 'Finding General Solutions Using Separation of Variables', 'FUN'],
        ['7.7', 'Finding Particular Solutions Using Initial Conditions and Separation of Variables', 'FUN'],
        ['7.8', 'Exponential Models with Differential Equations', 'FUN'],
        ['7.9', 'Logistic Models with Differential Equations (BC only)', 'FUN'],
      ],
    },
    {
      n: 8,
      title: 'Applications of Integration',
      topics: [
        ['8.1', 'Finding the Average Value of a Function on an Interval', 'CHA'],
        ['8.2', 'Connecting Position, Velocity, and Acceleration of Functions Using Integrals', 'CHA'],
        ['8.3', 'Using Accumulation Functions and Definite Integrals in Applied Contexts', 'CHA'],
        ['8.4', 'Finding the Area Between Curves Expressed as Functions of x', 'CHA'],
        ['8.5', 'Finding the Area Between Curves Expressed as Functions of y', 'CHA'],
        ['8.6', 'Finding the Area Between Curves That Intersect at More Than Two Points', 'CHA'],
        ['8.7', 'Volumes with Cross Sections: Squares and Rectangles', 'CHA'],
        ['8.8', 'Volumes with Cross Sections: Triangles and Semicircles', 'CHA'],
        ['8.9', 'Volume with Disc Method: Revolving Around the x- or y-Axis', 'CHA'],
        ['8.10', 'Volume with Disc Method: Revolving Around Other Axes', 'CHA'],
        ['8.11', 'Volume with Washer Method: Revolving Around the x- or y-Axis', 'CHA'],
        ['8.12', 'Volume with Washer Method: Revolving Around Other Axes', 'CHA'],
        ['8.13', 'The Arc Length of a Smooth, Planar Curve and Distance Traveled (BC only)', 'CHA'],
      ],
    },
    {
      n: 9,
      title: 'Parametric Equations, Polar Coordinates, and Vector-Valued Functions (BC only)',
      topics: [
        ['9.1', 'Defining and Differentiating Parametric Equations', 'CHA'],
        ['9.2', 'Second Derivatives of Parametric Equations', 'CHA'],
        ['9.3', 'Finding Arc Lengths of Curves Given by Parametric Equations', 'CHA'],
        ['9.4', 'Defining and Differentiating Vector-Valued Functions', 'CHA'],
        ['9.5', 'Integrating Vector-Valued Functions', 'FUN'],
        ['9.6', 'Solving Motion Problems Using Parametric and Vector-Valued Functions', 'FUN'],
        ['9.7', 'Defining Polar Coordinates and Differentiating in Polar Form', 'FUN'],
        ['9.8', 'Find the Area of a Polar Region or the Area Bounded by a Single Polar Curve', 'CHA'],
        ['9.9', 'Finding the Area of the Region Bounded by Two Polar Curves', 'CHA'],
      ],
    },
    {
      n: 10,
      title: 'Infinite Sequences and Series (BC only)',
      topics: [
        ['10.1', 'Defining Convergent and Divergent Infinite Series', 'LIM'],
        ['10.2', 'Working with Geometric Series', 'LIM'],
        ['10.3', 'The nth Term Test for Divergence', 'LIM'],
        ['10.4', 'Integral Test for Convergence', 'LIM'],
        ['10.5', 'Harmonic Series and p-Series', 'LIM'],
        ['10.6', 'Comparison Tests for Convergence', 'LIM'],
        ['10.7', 'Alternating Series Test for Convergence', 'LIM'],
        ['10.8', 'Ratio Test for Convergence', 'LIM'],
        ['10.9', 'Determining Absolute or Conditional Convergence', 'LIM'],
        ['10.10', 'Alternating Series Error Bound', 'LIM'],
        ['10.11', 'Finding Taylor Polynomial Approximations of Functions', 'LIM'],
        ['10.12', 'Lagrange Error Bound', 'LIM'],
        ['10.13', 'Radius and Interval of Convergence of Power Series', 'LIM'],
        ['10.14', 'Finding Taylor or Maclaurin Series for a Function', 'LIM'],
        ['10.15', 'Representing Functions as Power Series', 'LIM'],
      ],
    },
  ],
}

// -------------------------------------------------------------- AP Statistics

const STATISTICS: Ced = {
  slug: 'ap-statistics',
  name: 'AP Statistics (CED)',
  subject: 'Math',
  prefix: 'AP-STAT',
  bigIdeaLabel: 'Statistical Practices',
  // The current CED replaced the 2019 big ideas (VAR / UNC / DAT) with four
  // statistical practices. See AP_CED_VERSION_NOTES.
  bigIdeas: [
    ['SP1', 'Formulate Questions'],
    ['SP2', 'Collect Data'],
    ['SP3', 'Analyze Data'],
    ['SP4', 'Interpret Results'],
  ],
  note: 'Current CED: 5 units organised by statistical practice, not by the 2019 VAR/UNC/DAT big ideas.',
  units: [
    {
      n: 1,
      title: 'Exploring One-Variable Data and Collecting Data',
      topics: [
        ['1.1', 'Introducing Statistics: What Can We Learn from Data?'],
        ['1.2', 'Variables'],
        ['1.3', 'Tabular Representation and Summary Statistics for One Categorical Variable'],
        ['1.4', 'Graphical Representations for One Categorical Variable'],
        ['1.5', 'Graphical Representations for One Quantitative Variable'],
        ['1.6', 'Descriptions for One Quantitative Variable Distributions'],
        ['1.7', 'Summary Statistics for One Quantitative Variable'],
        ['1.8', 'Graphical Representations of Summary Statistics for One Quantitative Variable'],
        ['1.9', 'Comparisons of the Distributions for One Quantitative Variable'],
        ['1.10', 'The Investigative Question Revisited and Data Collection'],
        ['1.11', 'Random Sampling'],
        ['1.12', 'Potential Problems with Sampling'],
        ['1.13', 'Experimental Design'],
      ],
    },
    {
      n: 2,
      title: 'Probability, Random Variables, and Probability Distributions',
      topics: [
        ['2.1', 'Tabular and Graphical Representations for the Distributions of Two Categorical Variables'],
        ['2.2', 'Summary Statistics for Two Categorical Variables'],
        ['2.3', 'Estimating Probabilities Using Simulation'],
        ['2.4', 'Introduction to Probability'],
        ['2.5', 'Mutually Exclusive Events'],
        ['2.6', 'Conditional Probability'],
        ['2.7', 'Independent Events and Unions of Events'],
        ['2.8', 'Introduction to Random Variables and Probability Distributions'],
        ['2.9', 'Parameters of Random Variables'],
        ['2.10', 'The Binomial Distribution'],
        ['2.11', 'The Normal Distribution'],
        ['2.12', 'Sampling Distributions and the Central Limit Theorem'],
      ],
    },
    {
      n: 3,
      title: 'Inference for Categorical Data: Proportions',
      topics: [
        ['3.1', 'Estimators'],
        ['3.2', 'Sampling Distributions for Sample Proportions'],
        ['3.3', 'Constructing a Confidence Interval for a Population Proportion'],
        ['3.4', 'Justifying a Claim Based on a Confidence Interval for a Population Proportion'],
        ['3.5', 'Setting Up a Test for a Population Proportion'],
        ['3.6', 'p-Values'],
        ['3.7', 'Carrying Out a Test for a Population Proportion'],
        ['3.8', 'Potential Errors When Performing Tests'],
        ['3.9', 'Sampling Distributions for the Difference Between Sample Proportions'],
        ['3.10', 'Constructing a Confidence Interval for the Difference Between Two Population Proportions'],
        ['3.11', 'Justifying a Claim Based on a Confidence Interval for the Difference Between Two Population Proportions'],
        ['3.12', 'Setting Up a Test for the Difference Between Two Population Proportions'],
        ['3.13', 'Carrying Out a Test for the Difference Between Two Population Proportions'],
        ['3.14', 'Setting Up a Chi-Square Test for Homogeneity or Independence'],
        ['3.15', 'Carrying Out a Chi-Square Test for Homogeneity or Independence'],
      ],
    },
    {
      n: 4,
      title: 'Inference for Quantitative Data: Means',
      topics: [
        ['4.1', 'Sampling Distributions for Sample Means'],
        ['4.2', 'Constructing a Confidence Interval for a Population Mean or Population Mean Difference'],
        ['4.3', 'Justifying a Claim Based on a Confidence Interval for a Population Mean or Population Mean Difference'],
        ['4.4', 'Setting Up a Test for a Population Mean or Population Mean Difference'],
        ['4.5', 'Carrying Out a Test for a Population Mean or Population Mean Difference'],
        ['4.6', 'Sampling Distributions for the Difference Between Two Sample Means'],
        ['4.7', 'Constructing a Confidence Interval for the Difference Between Two Population Means'],
        ['4.8', 'Justifying a Claim Based on a Confidence Interval for the Difference Between Two Population Means'],
        ['4.9', 'Setting Up a Test for the Difference Between Two Population Means'],
        ['4.10', 'Carrying Out a Test for the Difference Between Two Population Means'],
      ],
    },
    {
      n: 5,
      title: 'Regression Analysis',
      topics: [
        ['5.1', 'Graphical Representations Between Two Quantitative Variables'],
        ['5.2', 'Correlation'],
        ['5.3', 'Linear Regression Models'],
        ['5.4', 'Residuals'],
        ['5.5', 'Least-Squares Regression'],
      ],
    },
  ],
}

// ----------------------------------------------------------------- AP Biology

const BIOLOGY: Ced = {
  slug: 'ap-biology',
  name: 'AP Biology (CED)',
  subject: 'Science',
  prefix: 'AP-BIO',
  bigIdeaLabel: 'Big Ideas',
  bigIdeas: [
    ['EVO', 'Evolution'],
    ['ENE', 'Energetics'],
    ['IST', 'Information Storage and Transmission'],
    ['SYI', 'Systems Interactions'],
  ],
  note: 'The Course at a Glance tags topics with science practices, not big ideas — the four big ideas spiral across units, so no per-topic big-idea mapping is published.',
  units: [
    {
      n: 1,
      title: 'Chemistry of Life',
      topics: [
        ['1.1', 'Structure of Water and Hydrogen Bonding'],
        ['1.2', 'Elements of Life'],
        ['1.3', 'Introduction to Macromolecules'],
        ['1.4', 'Carbohydrates'],
        ['1.5', 'Lipids'],
        ['1.6', 'Nucleic Acids'],
        ['1.7', 'Proteins'],
      ],
    },
    {
      n: 2,
      title: 'Cells',
      topics: [
        ['2.1', 'Cell Structure and Function'],
        ['2.2', 'Cell Size'],
        ['2.3', 'Plasma Membrane'],
        ['2.4', 'Membrane Permeability'],
        ['2.5', 'Membrane Transport'],
        ['2.6', 'Facilitated Diffusion'],
        ['2.7', 'Tonicity and Osmoregulation'],
        ['2.8', 'Mechanisms of Transport'],
        ['2.9', 'Cell Compartmentalization'],
        ['2.10', 'Origins of Cell Compartmentalization'],
      ],
    },
    {
      n: 3,
      title: 'Cellular Energetics',
      topics: [
        ['3.1', 'Enzymes'],
        ['3.2', 'Environmental Impacts on Enzyme Function'],
        ['3.3', 'Cellular Energy'],
        ['3.4', 'Photosynthesis'],
        ['3.5', 'Cellular Respiration'],
      ],
    },
    {
      n: 4,
      title: 'Cell Communication and Cell Cycle',
      topics: [
        ['4.1', 'Cell Communication'],
        ['4.2', 'Introduction to Signal Transduction'],
        ['4.3', 'Signal Transduction Pathways'],
        ['4.4', 'Feedback'],
        ['4.5', 'Cell Cycle'],
        ['4.6', 'Regulation of Cell Cycle'],
      ],
    },
    {
      n: 5,
      title: 'Heredity',
      topics: [
        ['5.1', 'Meiosis'],
        ['5.2', 'Meiosis and Genetic Diversity'],
        ['5.3', 'Mendelian Genetics'],
        ['5.4', 'Non-Mendelian Genetics'],
        ['5.5', 'Environmental Effects on Phenotype'],
      ],
    },
    {
      n: 6,
      title: 'Gene Expression and Regulation',
      topics: [
        ['6.1', 'DNA and RNA Structure'],
        ['6.2', 'DNA Replication'],
        ['6.3', 'Transcription and RNA Processing'],
        ['6.4', 'Translation'],
        ['6.5', 'Regulation of Gene Expression'],
        ['6.6', 'Gene Expression and Cell Specialization'],
        ['6.7', 'Mutations'],
        ['6.8', 'Biotechnology'],
      ],
    },
    {
      n: 7,
      title: 'Natural Selection',
      topics: [
        ['7.1', 'Introduction to Natural Selection'],
        ['7.2', 'Natural Selection'],
        ['7.3', 'Artificial Selection'],
        ['7.4', 'Population Genetics'],
        ['7.5', 'Hardy-Weinberg Equilibrium'],
        ['7.6', 'Evidence of Evolution'],
        ['7.7', 'Common Ancestry'],
        ['7.8', 'Continuing Evolution'],
        ['7.9', 'Phylogeny'],
        ['7.10', 'Speciation'],
        ['7.11', 'Variations in Populations'],
        ['7.12', 'Origins of Life on Earth'],
      ],
    },
    {
      n: 8,
      title: 'Ecology',
      topics: [
        ['8.1', 'Responses to the Environment'],
        ['8.2', 'Energy Flow Through Ecosystems'],
        ['8.3', 'Population Ecology'],
        ['8.4', 'Effect of Density on Populations'],
        ['8.5', 'Community Ecology'],
        ['8.6', 'Biodiversity'],
        ['8.7', 'Disruptions in Ecosystems'],
      ],
    },
  ],
}

// -------------------------------------------- AP Comparative Government

const COMP_GOV: Ced = {
  slug: 'ap-comparative-government',
  name: 'AP Comparative Government and Politics (CED)',
  subject: 'Social Studies',
  prefix: 'AP-COGO',
  bigIdeaLabel: 'Big Ideas',
  bigIdeas: [
    ['PAU', 'Power and Authority'],
    ['LEG', 'Legitimacy and Stability'],
    ['DEM', 'Democratization'],
    ['IEF', 'Internal/External Forces'],
    ['MPA', 'Methods of Political Analysis'],
  ],
  note: 'Five units; every topic carries exactly one big idea in the Course at a Glance.',
  units: [
    {
      n: 1,
      title: 'Political Systems, Regimes, and Governments',
      topics: [
        ['1.1', 'The Practice of Political Scientists', 'MPA'],
        ['1.2', 'Defining Political Organizations', 'PAU'],
        ['1.3', 'Democracy vs. Authoritarianism', 'PAU'],
        ['1.4', 'Democratization', 'PAU'],
        ['1.5', 'Sources of Power and Authority', 'PAU'],
        ['1.6', 'Change in Power and Authority', 'PAU'],
        ['1.7', 'Federal and Unitary Systems', 'PAU'],
        ['1.8', 'Political Legitimacy', 'LEG'],
        ['1.9', 'Sustaining Legitimacy', 'LEG'],
        ['1.10', 'Political Stability', 'LEG'],
      ],
    },
    {
      n: 2,
      title: 'Political Institutions',
      topics: [
        ['2.1', 'Parliamentary, Presidential, and Semi-Presidential Systems', 'PAU'],
        ['2.2', 'Comparing Parliamentary, Presidential, and Semi-Presidential Systems', 'PAU'],
        ['2.3', 'Executive Systems', 'PAU'],
        ['2.4', 'Executive Term Limits', 'PAU'],
        ['2.5', 'Removal of Executives', 'PAU'],
        ['2.6', 'Legislative Systems', 'PAU'],
        ['2.7', 'Independent Legislatures', 'PAU'],
        ['2.8', 'Judicial Systems', 'PAU'],
        ['2.9', 'Independent Judiciaries', 'PAU'],
      ],
    },
    {
      n: 3,
      title: 'Political Culture and Participation',
      topics: [
        ['3.1', 'Civil Society', 'IEF'],
        ['3.2', 'Political Culture', 'IEF'],
        ['3.3', 'Political Ideologies', 'IEF'],
        ['3.4', 'Political Values and Beliefs', 'IEF'],
        ['3.5', 'Nature and Role of Political Participation', 'DEM'],
        ['3.6', 'Forces that Impact Political Participation', 'DEM'],
        ['3.7', 'Civil Rights and Civil Liberties', 'DEM'],
        ['3.8', 'Political and Social Cleavages', 'LEG'],
        ['3.9', 'Challenges from Political and Social Cleavages', 'LEG'],
      ],
    },
    {
      n: 4,
      title: 'Party and Electoral Systems and Citizen Organizations',
      topics: [
        ['4.1', 'Electoral Systems and Rules', 'DEM'],
        ['4.2', 'Objectives of Election Rules', 'DEM'],
        ['4.3', 'Political Party Systems', 'PAU'],
        ['4.4', 'Role of Political Party Systems', 'PAU'],
        ['4.5', 'Impact of Social Movements and Interest Groups', 'IEF'],
        ['4.6', 'Pluralist and Corporatist Interests', 'IEF'],
      ],
    },
    {
      n: 5,
      title: 'Political and Economic Changes and Development',
      topics: [
        ['5.1', 'Impact of Global Economic and Technological Forces', 'IEF'],
        ['5.2', 'Political Responses to Global Market Forces', 'IEF'],
        ['5.3', 'Challenges from Globalization', 'IEF'],
        ['5.4', 'Policies and Economic Liberalization', 'IEF'],
        ['5.5', 'International and Supranational Organizations', 'LEG'],
        ['5.6', 'Adaptation of Social Policies', 'LEG'],
        ['5.7', 'Impact of Industrialization and Economic Development', 'LEG'],
        ['5.8', 'Causes and Effects of Demographic Change', 'LEG'],
        ['5.9', 'Impact of Natural Resources', 'LEG'],
      ],
    },
  ],
}

export const AP_CEDS: Ced[] = [CALCULUS, STATISTICS, BIOLOGY, COMP_GOV]

/**
 * Where a CSIS document cites codes that no longer exist in the current CED.
 * Surfaced in review rather than silently remapped — the document may simply be
 * running an older edition of the course on purpose.
 */
export const AP_CED_VERSION_NOTES: Record<string, string> = {
  'AP-STAT':
    'The CSIS AP Statistics document cites VAR, DAT and UNC. Those are the 2019 CED big ideas; the current CED replaced them with four statistical practices and reorganised nine units into five. Confirm which edition the course is running.',
  'AP-CALC':
    'The CSIS AP Calculus document cites LIM, FUN, CHA and DIF. LIM, FUN and CHA are the three current big ideas; DIF is not one of them. Confirm what DIF refers to.',
  'AP-BIO':
    'The CSIS AP Biology document cites ENE, SYI and EVO. These are valid big ideas, but College Board does not publish a per-topic big-idea mapping, so these can only align at big-idea level, not to units or topics.',
}

/** Topic → big idea, for the courses where College Board publishes the mapping. */
export const AP_TOPIC_BIG_IDEA: Record<string, string> = Object.fromEntries(
  AP_CEDS.flatMap((ced) =>
    ced.units.flatMap((unit) =>
      unit.topics
        .filter(([, , bigIdea]) => bigIdea)
        .map(([n, , bigIdea]) => [`${ced.prefix}.${n}`, `${ced.prefix}.${bigIdea}`]),
    ),
  ),
)

function toSpec(ced: Ced): FrameworkSpec {
  const units: FrameworkNode = {
    code: `${ced.prefix}.UNITS`,
    label: 'Units',
    children: ced.units.map((unit) => ({
      code: `${ced.prefix}.U${unit.n}`,
      label: `Unit ${unit.n}: ${unit.title}`,
      children: unit.topics.map(([n, title]) => ({
        code: `${ced.prefix}.${n}`,
        label: title,
      })),
    })),
  }

  const bigIdeas: FrameworkNode = {
    code: `${ced.prefix}.IDEAS`,
    label: ced.bigIdeaLabel,
    children: ced.bigIdeas.map(([code, label]) => ({
      code: `${ced.prefix}.${code}`,
      label,
    })),
  }

  return {
    name: ced.name,
    source: 'ap',
    kind: 'standard',
    subject: ced.subject,
    roots: [units, bigIdeas],
  }
}

export function buildApCeds(): FrameworkSpec[] {
  return AP_CEDS.map(toSpec)
}
