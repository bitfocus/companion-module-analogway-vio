export function getConfigFields() {
	return [
		{
			type: 'textinput',
			id: 'host',
			label: 'Address of the VIO 4K',
			width: 6,
			default: '192.168.2.140',
			minLength: 1,
		},
	]
}
