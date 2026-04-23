const { translateText } = require('./lib/translation');

async function test() {
  try {
    const result = await translateText('Hello world', 'Spanish');
    console.log('Translation result:', result);
  } catch (error) {
    console.error('Error:', error);
  }
}

test();