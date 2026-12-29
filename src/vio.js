import { InstanceStatus, TCPHelper } from '@companion-module/base'

const PORT = 10600
const MAX_CONTROLLERS = 5

const VIO_4K = 1024
const OTHER_MODELS = {
	97: 'NeXtage 16',
	98: 'SmartMatriX Ultra',
	99: 'Ascender 32',
	100: 'Ascender 48',
	102: 'Output Expander 16',
	103: 'Output Expander 32',
	104: 'Output Expander 48',
	105: 'NeXtage 16 - 4K',
	106: 'SmartMatriX Ultra - 4K',
	107: 'Ascender 32 - 4K',
	108: 'Ascender 48 - 4K',
	112: 'Ascender 16',
	113: 'Ascender 16 - 4K',
	114: 'Ascender 48 - 4K - PL',
	115: 'Output Expander 48 - 4K - PL',
	116: 'NeXtage 08',
	117: 'NeXtage 08 - 4K',
	118: 'Ascender 32 - 4K - PL',
	119: 'Output Expander 32 - 4K - PL',
}

const ERRORS = {
	10: 'unknown command',
	11: 'index out of range',
	12: 'too few or too many index values',
	13: 'value out of range',
}

export class Vio {
	#tcp
	#events
	#received = ''

	/**
	 * @param {{ host: string }} options
	 * @param {{ onStatus: Function, onLog: Function }} events
	 */
	constructor({ host }, events) {
		this.#events = events
		if (!host) {
			events.onStatus(InstanceStatus.BadConfig, 'Enter the address of the VIO 4K')
			return
		}
		events.onStatus(InstanceStatus.Connecting)
		this.#tcp = new TCPHelper(host, PORT)
		this.#tcp.on('status_change', (status, message) => events.onStatus(status, message))
		this.#tcp.on('error', (err) => events.onStatus(InstanceStatus.ConnectionFailure, err.message))
		this.#tcp.on('connect', () => {
			this.#received = ''
			this.send('') // Makes the VIO report the number of controllers
		})
		this.#tcp.on('data', (data) => this.#receive(data.toString('latin1')))
	}

	destroy() {
		this.#tcp?.destroy()
	}

	send(command) {
		if (!this.#tcp?.isConnected) {
			this.#events.onLog('warn', `Not connected, so this was not sent: ${command}`)
			return
		}
		this.#tcp.sendAsync(`${command}\n`).catch((err) => this.#events.onLog('warn', `Command failed: ${err.message}`))
	}

	#receive(text) {
		const lines = (this.#received + text).split('\r\n')
		this.#received = lines.pop()
		for (const line of lines) this.#handle(line)
	}

	#handle(line) {
		const [, type, number] = /(TPcon|DEV|TPver\d+,|E)(\d+)/.exec(line) ?? []
		if (type === 'TPcon') {
			this.#events.onLog('info', `Controllers connected to the VIO, including this one: ${number}`)
			if (number > MAX_CONTROLLERS)
				this.#giveUp(InstanceStatus.ConnectionFailure, `The VIO allows ${MAX_CONTROLLERS} controllers at the same time`)
			else this.send('?')
		} else if (type === 'DEV') {
			if (Number(number) === VIO_4K) this.send('0,TPver')
			else
				this.#giveUp(InstanceStatus.BadConfig, `This is not a VIO 4K but: ${OTHER_MODELS[number] ?? 'unknown model'}`)
		} else if (type === 'E' && number.length >= 2) {
			this.#events.onLog('warn', `The VIO refused a command: ${ERRORS[number] ?? line}`)
		} else if (type) {
			this.#events.onLog('info', `Command set version ${number}`)
		}
	}

	#giveUp(status, reason) {
		this.#tcp.destroy()
		this.#events.onStatus(status, reason)
		this.#events.onLog('error', reason)
	}
}
