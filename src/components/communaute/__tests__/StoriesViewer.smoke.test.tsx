// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import StoriesViewer, { type StoryUser } from '../StoriesViewer';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe('StoriesViewer smoke', () => {
  it('renders cleanly when opening a story without crashing (TDZ / undefined guards)', () => {
    const users: StoryUser[] = [
      {
        id: 'user-nadia',
        name: 'Nadia Cherif',
        avatarUrl: 'https://example.com/nadia.jpg',
        time: 'il y a 2 h',
        slides: [
          {
            storyId: 'story-1',
            image: '/assets/images/adventure-hiking.jpg',
            caption: 'Lever de soleil sur le Vercors',
            mediaType: 'image',
          },
        ],
      },
    ];

    render(
      <StoriesViewer
        users={users}
        startUser={0}
        myUserId="user-me"
        onClose={vi.fn()}
        onReply={vi.fn().mockResolvedValue(true)}
        onToggleLike={vi.fn()}
      />,
    );

    expect(screen.getByRole('dialog', { name: /Story de Nadia Cherif/i })).toBeTruthy();
    expect(screen.getByText('Nadia Cherif')).toBeTruthy();
  });

  it('handles out-of-range startUser safely without throwing', () => {
    const users: StoryUser[] = [
      {
        id: 'user-nadia',
        name: 'Nadia Cherif',
        slides: [{ storyId: 'story-1', image: '/assets/images/adventure-hiking.jpg' }],
      },
    ];

    expect(() =>
      render(<StoriesViewer users={users} startUser={99} onClose={vi.fn()} />),
    ).not.toThrow();
  });
});
