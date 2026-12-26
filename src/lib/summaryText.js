// Summaries as plain text, for copying.

export const videoSummaryText = (video, summary) => {
  const lines = [
    video.video_name,
    `Subject: ${video.subject} | Length: ${video.length}`,
    '='.repeat(50),
    '',
  ];
  summary.summary.Subject.forEach((subject, index) => {
    lines.push(
      `${index + 1}. ${subject.subject_title}`,
      `Time: ${subject.subject_start_time} - ${subject.subject_end_time}`,
      '',
      `Overview: ${subject.subject_overall_summary}`,
      '',
    );
    if (subject.description) lines.push(`Description: ${subject.description}`, '');
    const points = (subject.sub_summaries || []).flatMap((group) => group.properties || []);
    if (points.length) {
      lines.push(
        'Key Points:',
        ...points.map((p) => `• [${p.source_start_time} - ${p.source_end_time}] ${p.summary_text}`),
        '',
      );
    }
  });
  return lines.join('\n');
};

export const playlistSummaryText = (playlist, language, items) => [
  playlist.playlist_name,
  '='.repeat(playlist.playlist_name.length),
  `Language: ${language}`,
  `Total Videos with Summaries: ${items.length}`,
  ...items.map(({ video, summary }, index) =>
    `\n${'#'.repeat(60)}\nVIDEO ${index + 1}\n${'#'.repeat(60)}\n\n${videoSummaryText(video, summary)}`),
].join('\n');
