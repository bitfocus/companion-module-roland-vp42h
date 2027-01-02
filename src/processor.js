import { InstanceStatus, TCPHelper } from '@companion-module/base'

const PORT = 8023
const ANSWER_TIMEOUT = 1000
const GREETING_TIMEOUT = 1000

export class Processor {
	#tcp
	#events
	#password
	#passwordSent = false
	#ready = false
	#refused = false
	#received = ''
	#queue = []
	#current
	#timer

	/**
	 * @param {{ host: string, password?: string }} options
	 * @param {{ onStatus: Function, onLog: Function }} events
	 */
	constructor({ host, password }, events) {
		this.#events = events
		this.#password = password
		if (!host) {
			events.onStatus(InstanceStatus.BadConfig, 'Enter the address of the VP-42H')
			return
		}
		events.onStatus(InstanceStatus.Connecting)
		this.#tcp = new TCPHelper(host, PORT)
		this.#tcp.on('status_change', (status, message) => {
			// Being connected is not enough, the VP-42H may ask for a password first
			if (status !== InstanceStatus.Ok) events.onStatus(status, message)
		})
		this.#tcp.on('error', (err) => {
			this.#reset()
			events.onStatus(InstanceStatus.ConnectionFailure, err.message)
		})
		this.#tcp.on('end', () => {
			const refused = this.#passwordSent && !this.#ready
			this.#reset()
			if (refused) this.#loginFailed('The VP-42H did not accept the password')
		})
		this.#tcp.on('connect', () => {
			this.#reset()
			this.#awaitGreeting()
		})
		this.#tcp.on('data', (data) => this.#receive(data.toString('latin1')))
	}

	destroy() {
		this.#reset()
		this.#tcp?.destroy()
	}

	/** The VP-42H wants each command answered before the next one is sent */
	send(command) {
		if (!this.#tcp?.isConnected) {
			this.#events.onLog('warn', `Not connected, so this was not sent: ${command}`)
			return
		}
		if (this.#refused) {
			this.#events.onLog('warn', `Not logged in, so this was not sent: ${command}`)
			return
		}
		this.#queue.push(command)
		this.#sendNext()
	}

	#sendNext() {
		if (!this.#ready || this.#current || !this.#queue.length) return
		this.#current = this.#queue.shift()
		this.#timer = setTimeout(() => {
			this.#events.onLog('debug', `No answer to ${this.#current}`)
			this.#answered()
		}, ANSWER_TIMEOUT)
		this.#write(this.#current)
	}

	#write(text) {
		this.#tcp.sendAsync(`${text}\n`).catch((err) => this.#events.onLog('warn', `Sending failed: ${err.message}`))
	}

	#answered() {
		clearTimeout(this.#timer)
		this.#current = undefined
		this.#sendNext()
	}

	#loggedIn() {
		clearTimeout(this.#timer)
		this.#ready = true
		this.#events.onStatus(InstanceStatus.Ok)
		this.#sendNext()
	}

	#loginFailed(message) {
		clearTimeout(this.#timer)
		this.#refused = true
		this.#queue = []
		this.#events.onStatus(InstanceStatus.AuthenticationFailure, message)
	}

	#login() {
		clearTimeout(this.#timer)
		if (!this.#password) this.#loginFailed('The VP-42H asks for a password')
		else if (this.#passwordSent) this.#loginFailed('The VP-42H did not accept the password')
		else {
			this.#passwordSent = true
			this.#write(this.#password)
			this.#awaitGreeting()
		}
	}

	/** Firmware before 1.30 has no passwords and may not greet at all */
	#awaitGreeting() {
		this.#timer = setTimeout(() => this.#loggedIn(), GREETING_TIMEOUT)
	}

	#receive(text) {
		this.#received += text
		// The prompt doesn't end with a line feed
		if (/enter password:/i.test(this.#received)) {
			this.#received = ''
			this.#ready = false
			this.#login()
			return
		}
		if (!this.#ready) {
			if (!this.#refused && /welcome/i.test(this.#received)) this.#loggedIn()
			else return
		}
		const lines = this.#received.split('\n')
		this.#received = lines.pop()
		for (const line of lines) {
			const answer = line.match(/\b(ack|err),/)?.[1]
			if (answer === 'err') this.#events.onLog('warn', `The VP-42H refused ${this.#current ?? line.trim()}`)
			if (answer) this.#answered()
		}
	}

	#reset() {
		clearTimeout(this.#timer)
		this.#ready = false
		this.#refused = false
		this.#passwordSent = false
		this.#current = undefined
		this.#queue = []
		this.#received = ''
	}
}
