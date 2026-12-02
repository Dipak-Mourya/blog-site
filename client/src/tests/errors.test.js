import { getErrorMessage } from '../api/client';

describe('getErrorMessage', () => {
  it('reads the API error message', () => {
    const err = { response: { data: { error: { message: 'Post not found' } } } };
    expect(getErrorMessage(err)).toBe('Post not found');
  });

  it('joins validation details', () => {
    const err = {
      response: {
        data: {
          error: {
            message: 'Validation failed',
            details: [
              { field: 'title', message: 'Title must be at least 3 characters' },
              { field: 'content', message: 'Content must be at least 10 characters' },
            ],
          },
        },
      },
    };
    expect(getErrorMessage(err)).toBe(
      'Title must be at least 3 characters. Content must be at least 10 characters'
    );
  });

  it('falls back for network errors', () => {
    expect(getErrorMessage(new Error('Network Error'))).toBe('Network Error');
    expect(getErrorMessage({})).toBe('Something went wrong');
  });
});
