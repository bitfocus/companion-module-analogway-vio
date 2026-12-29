const numbered = (items, first = 0) => items.map((label, i) => ({ id: String(i + first), label }))

const INPUTS = [
	'DisplayPort',
	'HDMI Backpanel',
	'HD15-Analog',
	'Optical',
	'SDI',
	'DVI-D',
	'HDMI Frontpanel',
	'Option Card 1',
	'Option Card 2',
]

const TEST_PATTERNS = [
	'No Pattern',
	'Color Pattern',
	'Vertical Grey Scale',
	'Horizontal Grey Scale',
	'Vertical Color Bar',
	'Horizontal Color Bar',
	'Grid 16x16',
	'Grid 32x32',
	'Grid custom size',
	'SMPTE',
	'Horizontal Burst',
	'Vertical Burst',
	'Vertical Gradient',
	'Horizontal Gradient',
	'Crosshatch',
	'Checkerboard',
]

const OUTPUTS = [
	'Main output of master device',
	'Option 1 output of master device',
	'Option 2 output of master device',
	'Main output of slave device',
	'Option 1 output of slave device',
	'Option 2 output of slave device',
]

// Several action ids are the names of the commands, as buttons were saved with them in version 1
export function getActions(instance) {
	const send = (command) => instance.device?.send(command)
	const dropdown = (id, label, choices, initial = '0') => ({ type: 'dropdown', id, label, default: initial, choices })
	const number = (id, label, max) => ({ type: 'number', id, label, default: 1, min: 1, max })
	const onOff = (label, initial, choices = ['Off', 'On']) => dropdown('value', label, numbered(choices), initial)

	return {
		'1PCrpr': {
			name: 'Take',
			options: [],
			callback: () => send('1PCrpr'),
		},
		PCpum: {
			name: 'Use Autotake',
			options: [onOff('Autotake', '1')],
			callback: ({ options }) => send(`${options.value}PCpum`),
		},
		recallpreset: {
			name: 'Recall Preset',
			options: [number('preset', 'Preset', 16)],
			callback: ({ options }) => send(`${options.preset - 1},1PKrcr`),
		},
		PFfal: {
			name: 'Freeze',
			options: [onOff('Freeze', '0')],
			callback: ({ options }) => send(`${options.value}PFfal`),
		},
		// The second value of the view commands is the screen, which is always 0
		recallview: {
			name: 'Recall View',
			options: [number('view', 'View', 64)],
			callback: ({ options }) => send(`${options.view - 1},0,1PBirr`),
		},
		recallviewandinput: {
			name: 'Recall View and Input',
			options: [number('preset', 'View', 64), dropdown('input', 'Input', numbered(INPUTS))],
			callback: ({ options }) => send(`${options.preset - 1},0,${options.input},1PBrcr`),
		},
		PRinp: {
			name: 'Select Input',
			options: [dropdown('value', 'Input', numbered(['None', ...INPUTS]), '1')],
			callback: ({ options }) => send(`${options.value}PRinp`),
		},
		QFfor: {
			name: 'Display Quick Frame',
			options: [onOff('Display Quick Frame', '0', ['Hide', 'Show'])],
			callback: ({ options }) => send(`${options.value}QFfor`),
		},
		QFsel: {
			name: 'Select Quick Frame Slot',
			options: [number('value', 'Slot', 50)],
			callback: ({ options }) => send(`${options.value}QFsel`),
		},
		OUpat: {
			name: 'Switch Testpattern',
			options: [dropdown('0', 'Output', numbered(OUTPUTS)), dropdown('value', 'Testpattern', numbered(TEST_PATTERNS))],
			callback: ({ options }) => send(`${options['0']},${options.value}OUpat`),
		},
	}
}
