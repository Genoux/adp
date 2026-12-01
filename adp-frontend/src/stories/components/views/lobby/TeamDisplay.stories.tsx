import TeamDisplay from '@/app/components/views/lobby/TeamDisplay';
import { Team } from '@/app/types/models';
import { Meta, StoryFn } from '@storybook/react';
import React from 'react';

export default {
  title: 'Components/Lobby/TeamDisplay',
  component: TeamDisplay,
  argTypes: {
    team: { control: 'object' },
    isCurrentTeam: { control: 'boolean' },
  },
} as Meta;

const Template: StoryFn<typeof TeamDisplay> = (args) => (
  <TeamDisplay {...args} />
);

const createMockTeam = (overrides: Partial<Team> = {}): Team => ({
  can_select: false,
  color: 'blue',
  heroes_ban: [],
  heroes_selected: [],
  id: 1,
  is_turn: false,
  name: 'Team Name',
  ready: false,
  room_id: 1,
  ...overrides,
});

export const BlueTeam = Template.bind({});
BlueTeam.args = {
  team: createMockTeam({
    id: 1,
    name: 'Blue Team',
    color: 'blue',
    ready: false,
  }),
  isCurrentTeam: true,
};

export const RedTeam = Template.bind({});
RedTeam.args = {
  team: createMockTeam({
    id: 2,
    name: 'Red Team',
    color: 'red',
    ready: true,
  }),
  isCurrentTeam: false,
};
