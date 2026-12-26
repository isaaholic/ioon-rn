export type Theme = {
  background: string;
  chip: string;
  text: string;
  placeholder: string;
  closeIcon: string;
};

export const lightTheme: Theme = {
  background: '#F2F2F2',
  chip: '#DEDEDE',
  text: '#1A1A1A',
  placeholder: '#666666',
  closeIcon: '#4D4D4D',
};

export const darkTheme: Theme = {
  background: '#262626',
  chip: '#404040',
  text: '#FFFFFF',
  placeholder: '#A6A6A6',
  closeIcon: '#D9D9D9',
};
