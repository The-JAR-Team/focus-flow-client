import Segmented from './Segmented';

const LANGUAGES = [['English', 'English'], ['Hebrew', 'עברית']];

function LanguagePicker({ value, onChange }) {
  return (
    <Segmented
      label="Language"
      options={LANGUAGES.map(([id, label]) => ({ id, label }))}
      value={value}
      onChange={onChange}
    />
  );
}

export default LanguagePicker;
