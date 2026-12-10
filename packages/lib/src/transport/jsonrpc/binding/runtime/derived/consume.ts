export async function consume<T>(
	iterator: AsyncIterator<T>,
	onValue: (value: T) => void,
): Promise<void> {
	for (;;) {
		const { done, value } = await iterator.next();
		if (done) return;
		onValue(value);
	}
}
