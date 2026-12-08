
// Custom dropdown component for item descriptions
import React, {useEffect, useRef, useState} from "react";


export const DescriptionInput = ({
  value,
  onChange,
  dataItemId,
  commonDescriptions
}: {
  value: string;
  onChange: (value: string) => void;
  dataItemId: string;
  commonDescriptions: string[];
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [filteredOptions, setFilteredOptions] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  // Keep filteredOptions in sync with commonDescriptions
  useEffect(() => {
    if (!value) {
      setFilteredOptions(commonDescriptions);
    } else {
      // Re-filter if commonDescriptions changes
      const filtered = commonDescriptions.filter(desc =>
        desc.toLowerCase().includes(value.toLowerCase())
      );
      setFilteredOptions(filtered);
    }
  }, [commonDescriptions, value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    onChange(inputValue);

    // Filter options based on input
    const filtered = commonDescriptions.filter(desc =>
      desc.toLowerCase().includes(inputValue.toLowerCase())
    );
    setFilteredOptions(filtered);
    setShowDropdown(true);
    setSelectedIndex(-1);
  };

  const handleSelectOption = (option: string) => {
    onChange(option);
    setShowDropdown(false);
    setSelectedIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setShowDropdown(true);
      setFilteredOptions(commonDescriptions);
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < filteredOptions.length - 1 ? prev + 1 : prev
        );
        break;

      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;

      case 'Enter':
        if (showDropdown && selectedIndex >= 0 && filteredOptions[selectedIndex]) {
          e.preventDefault();
          handleSelectOption(filteredOptions[selectedIndex]);
        }
        break;

      case 'Escape':
        e.preventDefault();
        setShowDropdown(false);
        setSelectedIndex(-1);
        break;

      case 'Tab':
        setShowDropdown(false);
        setSelectedIndex(-1);
        break;
    }
  };

  const dropdownId = `dropdown-${dataItemId}`;
  const activeDescendantId = selectedIndex >= 0 ? `${dropdownId}-option-${selectedIndex}` : undefined;

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          setFilteredOptions(commonDescriptions);
          setShowDropdown(true);
        }}
        onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
        data-item-id={dataItemId}
        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        placeholder="Select or type item description"
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls={dropdownId}
        aria-activedescendant={activeDescendantId}
        aria-autocomplete="list"
      />
      {showDropdown && filteredOptions.length > 0 && (
        <div
          id={dropdownId}
          role="listbox"
          className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 overflow-y-auto"
        >
          {filteredOptions.map((option, idx) => (
            <div
              key={`${option}-${idx}`}
              id={`${dropdownId}-option-${idx}`}
              role="option"
              aria-selected={idx === selectedIndex}
              onClick={() => handleSelectOption(option)}
              className={`px-4 py-2 cursor-pointer text-gray-900 transition-colors ${
                idx === selectedIndex
                  ? 'bg-blue-100 hover:bg-blue-100'
                  : 'hover:bg-blue-50'
              }`}
            >
              {option}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};