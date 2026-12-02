/**
 * ARTICLE (seed): "When the water rises: how AI is changing the value of design expertise",
 * by Vlad Kyrieiev. The text is the author's, copied verbatim. The two schemes (workforce share,
 * the coastline) and the closing cards are layout additions that can be removed in the admin.
 */
import type { RichTextBlock, RichTextDoc } from '@/core/content/rich-text';

const text = (value: string) => ({ type: 'text' as const, text: value });
const paragraph = (value: string): RichTextBlock => ({
  type: 'paragraph',
  content: [text(value)],
});
const heading = (value: string): RichTextBlock => ({
  type: 'heading',
  attrs: { level: 2 },
  content: [text(value)],
});

export const WHEN_THE_WATER_RISES_EXCERPT =
  'The value has moved from doing to knowing. What farming, coastlines and junior designers tell us about the future of design work.';

export const whenTheWaterRises: RichTextDoc = {
  type: 'doc',
  content: [
    paragraph(
      'For most of the last twenty years, clients came to design studios with a clear request: here is our idea, please design it. The brief described the product, the studio produced the screens, and the value was in the execution. Good execution was scarce, so it was worth paying for.',
    ),
    paragraph(
      'That request is disappearing. AI tools can now turn a reasonably clear idea into convincing interfaces in minutes. They generate layouts, variations, copy and working prototypes faster than any team of people. If a company already knows exactly what it wants, it has never had more ways to get it made without a studio.',
    ),
    paragraph(
      'What clients ask us for now is different. They want us to tell them what the product should be: which problem to solve first, why users drop off at step three, how a fifteen-year-old ERP should evolve without breaking the daily work of the people who depend on it, and whether the idea is right at all.',
    ),
    paragraph(
      'The value has moved from doing to knowing. Expertise, direction and judgement are now what clients need. Execution still matters, but it no longer separates one team from another.',
    ),
    paragraph(
      'Other industries went through the same shift when new technology arrived. Farming, the oldest of them, is the closest parallel.',
    ),

    heading('What farming tells us about AI and design'),
    paragraph(
      'In 1900, 41 percent of the American workforce worked in agriculture. By 1970 it was 4 percent, and by 2000 just 1.9 percent (USDA). Farms did not produce less over that time. US farm output more than doubled between 1948 and 2013, while the land and labour going into it declined (strategy+business, citing USDA). In Great Britain, one farm worker fed about 25 people in 1900 and about 200 by 2010 (House of Commons Library, via Significance).',
    ),
    {
      type: 'image',
      attrs: {
        mediaId: null,
        asset: 'blog-farming-share.webp',
        alt: 'Bar chart: 41 percent of the US workforce worked in agriculture in 1900, 4 percent in 1970 and 1.9 percent in 2000',
        caption: 'Share of the US workforce employed in agriculture. Source: USDA.',
      },
    },
    paragraph(
      'Fewer people produced far more, and what it took to be useful on a farm changed completely.',
    ),
    paragraph(
      'A century ago, a twelve-year-old with a shovel was useful on a farm. The work was physical, the methods were passed down, and you learned the rest by doing it. There was a place for anyone willing to work.',
    ),
    paragraph(
      'A modern farmer runs expensive machinery on thin margins. They need to understand soil, seed genetics, weather data, GPS-guided equipment, commodity prices and the whole cycle from planting to sale. Farmers today have far more education and skills than farmers in 1900 (Historical Statistics of the United States). There is no job left for the twelve-year-old with the shovel, because a machine does that work better.',
    ),
    paragraph(
      'Technology made farming harder to enter. Fewer people were needed, each became far more productive, and the knowledge required before you could contribute went up sharply.',
    ),
    paragraph(
      'Design and software are going through the same change now, over a few years instead of a century.',
    ),

    heading('AI has raised the bar for designers'),
    paragraph(
      "Picture the market as a stretch of coastline. The water is the minimum level of expertise you need to provide real value. Designers are rocks of different heights. How far a rock rises above the water depends on the designer's expertise and the results they can deliver.",
    ),
    {
      type: 'image',
      attrs: {
        mediaId: null,
        asset: 'blog-coastline.webp',
        alt: 'Rocks of different heights on a coastline; the water has risen and covers the three lowest rocks',
        caption:
          'The market as a coastline: the water is the minimum level of expertise, the rocks are designers.',
      },
    },
    paragraph(
      'For years the water was low. If you knew your way around Photoshop or Figma, could follow a brief and produce clean screens, you were above it. You could earn your hundred dollars for a landing page or a few app screens, and there was plenty of that work to go round.',
    ),
    paragraph(
      "AI has raised the water a long way, and quickly. Turning a clear description into a decent-looking screen is now something a tool does in seconds, and often better than a designer with basic skills. A rock that stood comfortably above the surface two years ago is now underneath it, even though the designer's skills are no worse than before.",
    ),
    paragraph(
      'What stays above the water is what a tool cannot do on its own: understanding a business model, knowing which of fifty generated options actually serves the user, structuring a complex workflow so it still holds up with ten times the data, noticing that the brief itself is wrong, and taking responsibility for the decision. These are the skills that make a rock tall. And tall rocks now stand out even more, because AI makes them faster too.',
    ),
    {
      type: 'quote',
      attrs: {
        author: 'Vlad Kyrieiev',
        role: 'UX Architect and Partner at K&Z Design',
        logoMediaId: null,
        logoAlt: '',
      },
      content: [
        {
          type: 'paragraph',
          content: [
            text(
              'The value has moved from doing to knowing. Expertise, direction and judgement are now what clients need.',
            ),
          ],
        },
      ],
    },
    paragraph(
      'This is why "AI will replace designers" misses the point. AI replaces a level of design work. If your value sat at that level, it feels like replacement. If it sat above, you have just been handed a very capable tool.',
    ),

    heading('Fewer designers, more senior, more productive'),
    paragraph(
      'If the farming story holds, we already know the broad shape of what comes next for design and IT.',
    ),
    paragraph(
      'There will be fewer designers and developers overall, even though software matters more every year. Each person can now do far more, and work that once needed a team of five can be done by two experienced people who use AI well.',
    ),
    paragraph(
      'The people who remain will be more senior. The routine part of the job is what AI absorbs first: producing variations, building out screens, assembling components, writing boilerplate. What is left is the work that needs experience: framing the problem, making trade-offs, understanding users and the business at the same time, and working closely with product and engineering to ship something that holds up in the real world.',
    ),
    paragraph(
      'And they will be more productive than any generation before them. A senior designer who knows what good looks like can now explore, test, and refine at a pace that was not possible three years ago. The more experience a designer has, the more they get out of these tools.',
    ),
    paragraph(
      "The part of the market that shrinks most is the middle: people whose main value was turning someone else's idea into screens. That was a real and respectable profession, but on its own it is no longer enough.",
    ),

    heading('What happens to junior designers?'),
    paragraph('This is the question we find hardest to answer.'),
    paragraph(
      'The traditional junior role worked because routine work existed. A studio hired someone early in their career and gave them the repetitive tasks: resizing assets, documenting components, building out screen variations. They learned on the job and were genuinely useful while they learned. The routine paid for the training.',
    ),
    paragraph(
      'That routine is now what AI does. A junior designer today often costs a senior more time in review and correction than they save. The economics that made the role work have broken, and the traditional junior role is disappearing with them.',
    ),
    paragraph(
      'But seniors do not appear from nowhere. Every senior designer was a junior once. If nobody takes on juniors, in ten years there will be no one to replace the people who retire or leave. The industry needs a new way in.',
    ),
    paragraph(
      'More of that burden will probably move to education. Universities and specialised courses will have to produce people who arrive with much more than tool skills: research methods, systems thinking, an understanding of how software is built and how businesses make decisions.',
    ),
    paragraph(
      'Can education alone produce real specialists? Probably not. Commercial experience is hard to teach in a classroom, because it comes from working with clients and living with the consequences of your decisions. So companies will still have to bring new people in at some point, if only because the experienced generation will not be around forever.',
    ),
    paragraph(
      'Medicine offers a useful model. Doctors do not learn on paying patients without supervision. They spend years in education, then years in supervised residency, doing real work under close oversight before they practise on their own. Engineering works in a similar way. Both professions accepted long ago that mistakes are too costly to learn purely by trial and error.',
    ),
    paragraph(
      'Design and IT are heading the same way: more education before you start, a structured and supervised period once you do, and a much higher bar for entry. That is not necessarily bad for the profession, but it does mean the days of learning Figma over a summer and starting a career are over.',
    ),

    heading('What this means if you are hiring a design partner'),
    paragraph(
      'For companies building digital products, the practical consequence is simple: buy judgement, not output.',
    ),
    paragraph(
      'Screens are cheap now and getting cheaper. What stays expensive is a wrong decision built into a product and maintained for years: a workflow that does not match how people actually work, a structure that cannot handle the next hundred features, or a redesign that performs worse. So the questions worth asking a design partner have changed. The one that matters now is "who will be thinking about our product, and how much have they seen before?"',
    ),
    paragraph(
      'We feel this shift in our own work every day. AI has made us faster. It has not made knowing what to build any less valuable. That is why both partners stay directly involved in our projects. If judgement is now the most valuable part of design, the people with the most experience should be in the room where product decisions are made, not reviewing them from a distance.',
    ),
    {
      type: 'card',
      attrs: {
        kind: 'service',
        href: '/services/saas',
        title: 'SaaS web apps',
        mediaId: null,
        asset: 'menu-saas.webp',
      },
    },
    {
      type: 'card',
      attrs: {
        kind: 'service',
        href: '/services/mobile',
        title: 'Mobile apps',
        mediaId: null,
        asset: 'menu-mobile.webp',
      },
    },
    paragraph(
      'The water will keep rising. For designers and for the companies that hire them, the only sensible response is to keep the rocks growing.',
    ),
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Vlad Kyrieiev is a UX Architect and Partner at K&Z Design. He is a design entrepreneur with 12+ years of experience solving complex UX problems, and was previously Head of Design at a US-based ERP product company.',
          marks: [{ type: 'italic' }],
        },
      ],
    },
  ],
};
